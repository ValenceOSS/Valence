import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { mediaItem, musicAlbum } from "@ValenceServer/db/Schema";
import { createDatabaseFavouriteService } from "@ValenceServer/favourites/createDatabaseFavouriteService";
import { createDatabaseMusicPlays } from "@ValenceServer/music/mixes/createDatabaseMusicPlays";
import { createDatabaseRatingService } from "@ValenceServer/ratings/createDatabaseRatingService";
import { aHousehold } from "@ValenceServer/testing/aHousehold";
import { aTrackRow } from "@ValenceServer/testing/aTrackRow";
import { createDatabaseMusicService } from "@ValenceServer/music/createDatabaseMusicService";
import { createDatabaseMusicStore } from "@ValenceServer/music/createDatabaseMusicStore";

const STARTING_POSTGRES_MS = 60_000;

/**
 * A household with two artists on its shelves: Low, with a new album, an old one and one of no
 * known year, each with a cover, and Other, whose one album shares a genre with Low's newest.
 *
 * @returns The music service, the database, Pat watching, and what was kept.
 */
const aShelf = async () => {
  const { db, viewer } = await aHousehold();
  const store = createDatabaseMusicStore(db);
  const low = await store.keepArtist("music", "Low", null);
  const other = await store.keepArtist("music", "Other", null);
  const album = async (artistId: string, title: string, year: number | null, genres: string[]) => {
    const kept = await store.keepAlbum({
      libraryId: "music",
      artistId,
      title,
      year,
      genres,
      isCompilation: false,
      musicbrainzId: null,
      releaseGroupMusicbrainzId: null,
    });

    await store.setAlbumArtwork(kept.id, `/art/${title}.jpg`);

    return kept.id;
  };
  const newest = await album(low.id, "Hey What", 2021, ["slowcore"]);
  const oldest = await album(low.id, "Things We Lost", 2001, ["indie"]);
  const undated = await album(low.id, "Undated", null, []);
  const others = await album(other.id, "Elsewhere 100%", 2020, ["slowcore"]);
  const song = async (albumId: string, artistId: string, path: string, isExplicit = false) => {
    await store.keepTrack(
      aTrackRow({
        albumId,
        artistIds: [artistId],
        path,
        title: path,
        isExplicit,
        durationSeconds: 200,
        sizeBytes: 3_000_000_000,
      }),
    );
    const [item] = await db
      .select({ id: mediaItem.id })
      .from(mediaItem)
      .where(eq(mediaItem.path, path));

    return item?.id ?? "";
  };
  const seed = await song(newest, low.id, "/music/white horses.flac", true);

  await song(newest, low.id, "/music/days like these.flac");
  await song(oldest, low.id, "/music/embrace.flac");
  await song(undated, low.id, "/music/nothing.flac");
  const kin = await song(others, other.id, "/music/kin.flac");

  return {
    db,
    viewer,
    music: createDatabaseMusicService(db),
    low: low.id,
    other: other.id,
    newest,
    oldest,
    undated,
    others,
    seed,
    kin,
  };
};

describe("createDatabaseMusicService", { timeout: STARTING_POSTGRES_MS }, () => {
  it("tallies an album’s songs, length and size as numbers, and whether any is explicit", async () => {
    const { viewer, music, newest } = await aShelf();

    const albums = await music.listAlbums(viewer);
    const hey = albums.find((album) => album.id === newest);
    const others = albums.find((album) => album.title === "Elsewhere 100%");

    expect(hey).toMatchObject({
      trackCount: 2,
      durationSeconds: 400,
      sizeBytes: 6_000_000_000,
      isExplicit: true,
    });
    expect(others).toMatchObject({ trackCount: 1, isExplicit: false });
  });

  it("counts and lists only the songs still there, and an artist only while one of theirs is", async () => {
    const { db, viewer, music, newest, seed, kin } = await aShelf();
    const gone = new Date("2026-10-01T00:00:00.000Z");

    await db.update(mediaItem).set({ missingSince: gone }).where(eq(mediaItem.id, seed));
    await db.update(mediaItem).set({ missingSince: gone }).where(eq(mediaItem.id, kin));

    const albums = await music.listAlbums(viewer);
    const artists = await music.listArtists(viewer);

    expect(albums.find((album) => album.id === newest)).toMatchObject({
      trackCount: 1,
      durationSeconds: 200,
      sizeBytes: 3_000_000_000,
      isExplicit: false,
    });
    expect(albums.map((album) => album.title)).not.toContain("Elsewhere 100%");
    expect(artists.map((artist) => artist.name)).toEqual(["Low"]);
    expect(artists[0]).toMatchObject({ albumCount: 3, trackCount: 3 });
  });

  it("lists no artist whose own albums have all gone missing, though they guest on another", async () => {
    const { db, viewer, music } = await aShelf();
    const store = createDatabaseMusicStore(db);
    const guest = await store.keepArtist("music", "Guest", null);
    const [lowAlbum] = await music.listAlbums(viewer, { order: "title" });
    const theirs = await store.keepAlbum({
      libraryId: "music",
      artistId: guest.id,
      title: "Their Own",
      year: null,
      genres: [],
      isCompilation: false,
      musicbrainzId: null,
      releaseGroupMusicbrainzId: null,
    });

    await store.keepTrack(
      aTrackRow({ albumId: theirs.id, artistIds: [guest.id], path: "/music/their own.flac" }),
    );
    await store.keepTrack(
      aTrackRow({
        albumId: lowAlbum?.id ?? "",
        artistIds: [guest.id],
        path: "/music/guest spot.flac",
      }),
    );
    await store.setAside("music", ["/music/their own.flac"], new Date("2026-10-01T00:00:00.000Z"));

    expect((await music.listArtists(viewer)).map((artist) => artist.name)).not.toContain("Guest");
  });

  it("links an artist to the albums they are credited on, where none is their own", async () => {
    const { db, viewer, music } = await aShelf();
    const store = createDatabaseMusicStore(db);
    const guest = await store.keepArtist("music", "Guest", null);
    const [lowAlbum] = await music.listAlbums(viewer, { order: "title" });

    await store.keepTrack(
      aTrackRow({
        albumId: lowAlbum?.id ?? "",
        artistIds: [guest.id],
        path: "/music/guest spot.flac",
      }),
    );

    expect(await music.readArtistLinks(viewer, guest.id)).toMatchObject({
      name: "Guest",
      albums: [{ id: lowAlbum?.id, title: lowAlbum?.title }],
    });
  });

  it("lists albums and artists a page at a time, each page carrying on where the last stopped", async () => {
    const { viewer, music } = await aShelf();

    const albums = await music.listAlbums(viewer, { order: "title" });
    const albumPages = [
      ...(await music.listAlbums(viewer, { order: "title", limit: 3 })),
      ...(await music.listAlbums(viewer, { order: "title", limit: 3, offset: 3 })),
    ];
    const artists = await music.listArtists(viewer);
    const artistPages = [
      ...(await music.listArtists(viewer, { limit: 1 })),
      ...(await music.listArtists(viewer, { limit: 1, offset: 1 })),
    ];

    expect(albums).toHaveLength(4);
    expect(albumPages.map((album) => album.id)).toEqual(albums.map((album) => album.id));
    expect(artists).toHaveLength(2);
    expect(artistPages.map((artist) => artist.id)).toEqual(artists.map((artist) => artist.id));
  });

  it("lists artists A to Z, or those whose music was added latest first", async () => {
    const { db, viewer, music, low, other, oldest, others } = await aShelf();

    await db
      .update(musicAlbum)
      .set({ addedAt: new Date("2026-01-01T00:00:00.000Z") })
      .where(eq(musicAlbum.artistId, low));
    await db
      .update(musicAlbum)
      .set({ addedAt: new Date("2026-06-01T00:00:00.000Z") })
      .where(eq(musicAlbum.id, others));

    expect((await music.listArtists(viewer)).map((artist) => artist.id)).toEqual([low, other]);
    expect(
      (await music.listArtists(viewer, { order: "recent" })).map((artist) => artist.id),
    ).toEqual([other, low]);

    await db
      .update(musicAlbum)
      .set({ addedAt: new Date("2026-09-01T00:00:00.000Z") })
      .where(eq(musicAlbum.id, oldest));

    expect(
      (await music.listArtists(viewer, { order: "recent" })).map((artist) => artist.id),
    ).toEqual([low, other]);
  });

  it("lists only the albums and artists asked for by id, and none for no ids", async () => {
    const { viewer, music, low, newest, oldest } = await aShelf();

    expect(
      (await music.listAlbums(viewer, { ids: [newest, oldest] }))
        .map((album) => album.id)
        .toSorted(),
    ).toEqual([newest, oldest].toSorted());
    expect(await music.listAlbums(viewer, { ids: [] })).toEqual([]);
    expect((await music.listArtists(viewer, { ids: [low] })).map((artist) => artist.id)).toEqual([
      low,
    ]);
    expect(await music.listArtists(viewer, { ids: [] })).toEqual([]);
  });

  it("counts an artist’s albums and songs, and pictures them by their newest dated cover", async () => {
    const { viewer, music, low, newest } = await aShelf();

    const artists = await music.listArtists(viewer);

    expect(artists.find((artist) => artist.id === low)).toMatchObject({
      albumCount: 3,
      trackCount: 4,
      imageAlbumId: newest,
      isFavourite: false,
    });
  });

  it("follows an artist once, and says whether there was one to follow or unfollow", async () => {
    const { viewer, music, low } = await aShelf();

    await expect(music.keepArtist("pat", low)).resolves.toBe(true);
    await expect(music.keepArtist("pat", low)).resolves.toBe(true);
    await expect(music.keepArtist("pat", "nobody")).resolves.toBe(false);

    const followed = await music.listArtists(viewer, { onlyFavourites: true });

    expect(followed.map((artist) => [artist.id, artist.isFavourite])).toEqual([[low, true]]);
    await expect(music.dropArtist("pat", low)).resolves.toBe(true);
    await expect(music.dropArtist("pat", low)).resolves.toBe(false);
  });

  it("keeps compilations to a page of their own, never listing Various Artists as an act", async () => {
    const { db, viewer, music } = await aShelf();
    const store = createDatabaseMusicStore(db);
    const various = await store.keepArtist("music", "Various Artists", null);
    const compilation = await store.keepAlbum({
      libraryId: "music",
      artistId: various.id,
      title: "A Sampler",
      year: 2020,
      genres: [],
      isCompilation: true,
      musicbrainzId: null,
      releaseGroupMusicbrainzId: null,
    });

    await store.keepTrack(
      aTrackRow({ albumId: compilation.id, artistIds: [various.id], path: "/music/sampler.flac" }),
    );

    expect((await music.listArtists(viewer)).map((artist) => artist.name)).toEqual([
      "Low",
      "Other",
    ]);
    expect((await music.search(viewer, "various")).artists).toEqual([]);
    expect(
      (await music.listAlbums(viewer, { onlyCompilations: true })).map((album) => album.title),
    ).toEqual(["A Sampler"]);
    expect((await music.listAlbums(viewer)).map((album) => album.title)).toContain("A Sampler");
    await expect(music.readArtist(viewer, various.id)).resolves.not.toBeNull();
  });

  it("puts a song called exactly what was typed ahead of a shorter name holding it", async () => {
    const { db, viewer, music, seed, kin } = await aShelf();

    await db.update(mediaItem).set({ title: "S.W.A.T." }).where(eq(mediaItem.id, seed));
    await db.update(mediaItem).set({ title: "Swat 2" }).where(eq(mediaItem.id, kin));

    expect((await music.search(viewer, "swat")).tracks.map((track) => track.title)).toEqual([
      "S.W.A.T.",
      "Swat 2",
    ]);
  });

  it("searches whatever the case, and takes a % as written", async () => {
    const { viewer, music, low } = await aShelf();

    const found = await music.search(viewer, "HEY");
    const literal = await music.search(viewer, "100%");
    const wild = await music.search(viewer, "l_w");

    expect(found.albums.map((album) => album.title)).toEqual(["Hey What"]);
    expect(literal.albums.map((album) => album.title)).toEqual(["Elsewhere 100%"]);
    expect((await music.search(viewer, "low")).artists.map((artist) => artist.id)).toEqual([low]);
    expect(wild.artists).toEqual([]);
  });

  it("picks songs sharing a genre with the ones played", async () => {
    const { viewer, music, seed, kin } = await aShelf();

    const picks = await music.listPicks(viewer, [seed], 20);

    expect(picks.map((track) => track.id)).toContain(kin);
    expect(picks.map((track) => track.id)).not.toContain(seed);
  });

  it("lists what was liked, the latest first", async () => {
    const { db, viewer, music, seed, kin } = await aShelf();
    const favourites = createDatabaseFavouriteService(db);

    await favourites.keep("pat", kin);
    await new Promise((settle) => setTimeout(settle, 5));
    await favourites.keep("pat", seed);

    const liked = await music.listLiked(viewer);

    expect(liked.map((track) => track.id)).toEqual([seed, kin]);
  });

  it("lists every song that may be heard, with its album’s year, genres and cover, and who made it", async () => {
    const { viewer, music, low, newest, seed } = await aShelf();

    const songs = await music.listCatalogue(viewer);
    const white = songs.find((song) => song.id === seed);

    expect(songs).toHaveLength(5);
    expect(white).toEqual({
      id: seed,
      title: "/music/white horses.flac",
      albumId: newest,
      hasArtwork: true,
      year: 2021,
      genres: ["slowcore"],
      artists: [{ id: low, name: "Low" }],
    });
  });
  it("lists albums of a genre, of years either way round, and by their artist", async () => {
    const { viewer, music, newest, oldest, undated, others } = await aShelf();
    const ids = async (options: Parameters<typeof music.listAlbums>[1]) =>
      (await music.listAlbums(viewer, options)).map((album) => album.id);

    expect(await ids({ order: "title", genre: "slowcore" })).toEqual([others, newest]);
    expect(await ids({ order: "year", years: { from: 2000, to: 2021 } })).toEqual([
      oldest,
      others,
      newest,
    ]);
    expect(await ids({ order: "year", years: { from: 2021, to: 2000 } })).toEqual([
      newest,
      others,
      oldest,
    ]);
    expect(await ids({ order: "artist" })).toEqual([newest, oldest, undated, others]);
  });

  it("ranks albums by how lately and how often the person played them, and by their stars", async () => {
    const { db, viewer, music, newest, oldest, others, seed, kin } = await aShelf();
    const plays = createDatabaseMusicPlays(db);
    const ratings = createDatabaseRatingService(db);
    const ids = async (order: "played" | "mostPlayed" | "rated") =>
      (await music.listAlbums(viewer, { order })).map((album) => album.id);

    await plays.record("pat", seed, Date.parse("2026-11-01T12:00:00Z"));
    await plays.record("pat", seed, Date.parse("2026-11-02T12:00:00Z"));
    await plays.record("pat", kin, Date.parse("2026-11-05T12:00:00Z"));
    await ratings.set("pat", { mediaId: kin }, 2);
    await ratings.set("pat", { mediaId: seed }, 5);

    expect(await ids("played")).toEqual([others, newest]);
    expect(await ids("mostPlayed")).toEqual([newest, others]);
    expect(await ids("rated")).toEqual([newest, others]);
    expect(await ids("rated")).not.toContain(oldest);
    await expect(
      music.listAlbums({ ...viewer, profileId: null }, { order: "mostPlayed" }),
    ).resolves.toEqual([]);
  });

  it("counts the albums and songs in each genre, and lists the songs in one", async () => {
    const { viewer, music, seed, kin } = await aShelf();

    const genres = await music.countGenres(viewer);
    const songs = await music.listInGenre(viewer, "slowcore", { limit: 10, offset: 0 });
    const second = await music.listInGenre(viewer, "slowcore", { limit: 10, offset: 1 });

    expect(genres).toEqual([
      { name: "indie", albums: 1, songs: 1 },
      { name: "slowcore", albums: 2, songs: 3 },
    ]);
    expect(await music.listGenres(viewer)).toEqual(["indie", "slowcore"]);
    expect(songs.map((track) => track.id)).toEqual([kin, expect.any(String), seed]);
    expect(second).toHaveLength(2);
  });

  it("pictures an artist by their own picture, or else their newest dated album cover", async () => {
    const { db, viewer, music, low, other } = await aShelf();
    const store = createDatabaseMusicStore(db);

    await expect(music.readArtistPicture(viewer, low)).resolves.toBe("/art/Hey What.jpg");

    await store.setArtistImage(other, "/art/other.webp");

    await expect(music.readArtistPicture(viewer, other)).resolves.toBe("/art/other.webp");
    await expect(music.readArtistPicture(viewer, "nobody")).resolves.toBeNull();
  });
});
