import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { mediaItem, musicArtist, musicTrack, musicTrackArtist } from "@ValenceServer/db/Schema";
import { aHousehold } from "@ValenceServer/testing/aHousehold";
import { aTrackRow } from "@ValenceServer/testing/aTrackRow";
import { createDatabaseMusicStore } from "@ValenceServer/music/createDatabaseMusicStore";

const STARTING_POSTGRES_MS = 60_000;

/**
 * A music store over a fresh household, with one artist and one album of theirs already kept.
 *
 * @returns The store, its database, and the artist and album.
 */
const aStoreWithAnAlbum = async () => {
  const { db } = await aHousehold();
  const store = createDatabaseMusicStore(db);
  const artist = await store.keepArtist("music", "Low", null);
  const album = await store.keepAlbum({
    libraryId: "music",
    artistId: artist.id,
    title: "Hey What",
    year: 2021,
    genres: ["slowcore"],
    isCompilation: false,
    musicbrainzId: null,
    releaseGroupMusicbrainzId: null,
  });

  return { db, store, artist, album };
};

describe("createDatabaseMusicStore", { timeout: STARTING_POSTGRES_MS }, () => {
  it("finds the same artist and album again rather than keeping them twice", async () => {
    const { store, artist, album } = await aStoreWithAnAlbum();

    await expect(store.keepArtist("music", "low", "mbid")).resolves.toEqual({
      id: artist.id,
      hasImage: false,
    });
    await expect(
      store.keepAlbum({
        libraryId: "music",
        artistId: artist.id,
        title: "hey what",
        year: 2021,
        genres: [],
        isCompilation: false,
        musicbrainzId: null,
        releaseGroupMusicbrainzId: null,
      }),
    ).resolves.toEqual({ id: album.id, hasArtwork: false, isCorrected: false });
  });

  it("finds an album again from a track that says nothing more about it", async () => {
    const { store, artist, album } = await aStoreWithAnAlbum();

    await expect(
      store.keepAlbum({
        libraryId: "music",
        artistId: artist.id,
        title: "Hey What",
        year: null,
        genres: [],
        isCompilation: false,
        musicbrainzId: null,
        releaseGroupMusicbrainzId: null,
      }),
    ).resolves.toEqual({ id: album.id, hasArtwork: false, isCorrected: false });
  });

  it("finds an artist credited under another name by the MusicBrainz id they share", async () => {
    const { db } = await aHousehold();
    const store = createDatabaseMusicStore(db);
    const artist = await store.keepArtist("music", "Beyoncé", "beyonce-id");

    await expect(store.keepArtist("music", "Beyoncé Knowles", "beyonce-id")).resolves.toEqual(
      artist,
    );
    await expect(store.keepArtist("films", "Beyoncé Knowles", "beyonce-id")).resolves.not.toEqual(
      artist,
    );
  });

  it("never follows an id kept on a joint credit, which is only one of its artists’", async () => {
    const { db } = await aHousehold();
    const store = createDatabaseMusicStore(db);
    const duet = await store.keepArtist("music", "One & Another", "one-id");
    const one = await store.keepArtist("music", "One", "one-id");

    expect(one).not.toEqual(duet);
    await expect(store.keepArtist("music", "One Alone", "one-id")).resolves.toEqual(one);
    await expect(store.keepArtist("music", "One & Another", null)).resolves.toEqual(duet);
  });

  it("follows an id two spellings were kept under to the one kept first", async () => {
    const { db } = await aHousehold();
    const store = createDatabaseMusicStore(db);
    const first = await store.keepArtist("music", "One", null);
    const second = await store.keepArtist("music", "One Alone", null);

    await db
      .update(musicArtist)
      .set({ addedAt: new Date("2020-01-01T00:00:00Z") })
      .where(eq(musicArtist.id, first.id));

    await db
      .update(musicArtist)
      .set({ musicbrainzId: "one-id" })
      .where(eq(musicArtist.libraryId, "music"));

    await expect(store.keepArtist("music", "One Alone", "one-id")).resolves.toEqual(first);
    expect(second).not.toEqual(first);
  });

  it("files a name misread from the wrong encoding under the artist it was misread from", async () => {
    const { db } = await aHousehold();
    const store = createDatabaseMusicStore(db);
    const artist = await store.keepArtist("music", "Beyoncé", null);

    await expect(store.keepArtist("music", "Beyonc�", null)).resolves.toEqual(artist);

    const names = await db
      .select({ name: musicArtist.name })
      .from(musicArtist)
      .where(eq(musicArtist.libraryId, "music"));

    expect(names).toEqual([{ name: "Beyoncé" }]);
  });

  it("puts right an artist kept under a misread name once the clean name turns up", async () => {
    const { db } = await aHousehold();
    const store = createDatabaseMusicStore(db);
    const misread = await store.keepArtist("music", "Bj�rk", null);

    await expect(store.keepArtist("music", "Björk", "bjork-id")).resolves.toEqual(misread);

    const [row] = await db
      .select({
        name: musicArtist.name,
        nameKey: musicArtist.nameKey,
        musicbrainzId: musicArtist.musicbrainzId,
      })
      .from(musicArtist)
      .where(eq(musicArtist.id, misread.id));

    expect(row).toEqual({ name: "Björk", nameKey: "bjork", musicbrainzId: "bjork-id" });
    await expect(store.keepArtist("music", "Bj�rk", null)).resolves.toEqual(misread);
  });

  it("names an artist kept under a misread name cleanly once a clean name arrives with its id", async () => {
    const { db } = await aHousehold();
    const store = createDatabaseMusicStore(db);
    const misread = await store.keepArtist("music", "Beyonc\uFFFD", "beyonce-id");

    await expect(store.keepArtist("music", "Beyoncé", "beyonce-id")).resolves.toEqual(misread);
    await expect(
      db
        .select({ name: musicArtist.name, nameKey: musicArtist.nameKey })
        .from(musicArtist)
        .where(eq(musicArtist.id, misread.id)),
    ).resolves.toEqual([{ name: "Beyoncé", nameKey: "beyonce" }]);
  });

  it("follows an id to the cleanly named artist where a misread one shares it", async () => {
    const { db } = await aHousehold();
    const store = createDatabaseMusicStore(db);
    const misread = await store.keepArtist("music", "Beyonc\uFFFD", null);
    const clean = await store.keepArtist("music", "Beyoncé", null);

    await db
      .update(musicArtist)
      .set({ musicbrainzId: "beyonce-id" })
      .where(eq(musicArtist.libraryId, "music"));
    await db
      .update(musicArtist)
      .set({ addedAt: new Date("2020-01-01T00:00:00Z") })
      .where(eq(musicArtist.id, misread.id));

    await expect(store.keepArtist("music", "Beyonc\uFFFD", "beyonce-id")).resolves.toEqual(clean);
    await expect(store.keepArtist("music", "Beyoncé", "beyonce-id")).resolves.toEqual(clean);
  });

  it("keeps a misread name apart where it could be either of two artists", async () => {
    const { db } = await aHousehold();
    const store = createDatabaseMusicStore(db);
    const first = await store.keepArtist("music", "Björk", null);
    const second = await store.keepArtist("music", "Bjärk", null);
    const misread = await store.keepArtist("music", "Bj�rk", null);

    expect([first.id, second.id]).not.toContain(misread.id);
  });

  it("files a solo artist under themselves, not under a joint credit holding their id", async () => {
    const { db } = await aHousehold();
    const store = createDatabaseMusicStore(db);
    const duet = await store.keepArtist("music", "Loreen x Eliphant", null);
    const spelt = await store.keepArtist("music", "Lorine", "loreen-id");

    await store.mergeArtists(duet.id, [spelt.id]);

    const solo = await store.keepArtist("music", "Loreen", "loreen-id");

    expect(solo.id).not.toBe(duet.id);
    await expect(store.keepArtist("music", "Lorine", null)).resolves.toEqual(duet);
  });

  it("separates a merged name, handing back every song of the artist to read again", async () => {
    const { db, store, artist, album } = await aStoreWithAnAlbum();
    const other = await store.keepArtist("music", "Lowe", "lowe-id");

    await store.keepTrack(
      aTrackRow({ albumId: album.id, path: "/music/a.flac", artistIds: [artist.id] }),
    );
    await store.mergeArtists(artist.id, [other.id]);

    await expect(store.separateArtistAlias(artist.id, "LOWE")).resolves.toEqual({
      libraryId: "music",
      paths: ["/music/a.flac"],
    });
    await expect(store.listArtistAliases(artist.id)).resolves.toEqual([]);
    await expect(
      db
        .select({ musicbrainzId: musicArtist.musicbrainzId })
        .from(musicArtist)
        .where(eq(musicArtist.id, artist.id)),
    ).resolves.toEqual([{ musicbrainzId: null }]);
    await expect(store.keepArtist("music", "Lowe", null)).resolves.not.toEqual(artist);
  });

  it("matches an artist to MusicBrainz, merging it into one the library knows as that artist", async () => {
    const { db } = await aHousehold();
    const store = createDatabaseMusicStore(db);
    const duet = await store.keepArtist("music", "Ossian Grey & Renée Vale", null);
    const holder = await store.keepArtist("music", "Ossian Grey", "grey-id");

    await db
      .update(musicArtist)
      .set({ musicbrainzId: "grey-id", addedAt: new Date("2020-01-01T00:00:00Z") })
      .where(eq(musicArtist.id, duet.id));

    const other = await store.keepArtist("music", "O. Grey", null);
    const lone = await store.keepArtist("music", "Somebody", null);

    await expect(store.matchArtist(other.id, "grey-id")).resolves.toEqual({ artistId: holder.id });
    await expect(store.listArtistAliases(holder.id)).resolves.toEqual(["O. Grey"]);
    await expect(store.matchArtist(lone.id, "somebody-id")).resolves.toEqual({
      artistId: lone.id,
    });
    await expect(store.matchArtist(lone.id, null)).resolves.toEqual({ artistId: lone.id });
    await expect(
      db
        .select({ id: musicArtist.id, musicbrainzId: musicArtist.musicbrainzId })
        .from(musicArtist)
        .where(eq(musicArtist.id, lone.id)),
    ).resolves.toEqual([{ id: lone.id, musicbrainzId: null }]);
    await expect(store.matchArtist("nobody", "grey-id")).resolves.toBeNull();
    expect(duet.id).not.toBe(holder.id);
  });

  it("separates nothing that was never merged", async () => {
    const { store, artist } = await aStoreWithAnAlbum();

    await expect(store.separateArtistAlias(artist.id, "Somebody")).resolves.toBeNull();
    await expect(store.separateArtistAlias("nobody", "Low")).resolves.toBeNull();
    await expect(store.listArtistAliases("nobody")).resolves.toBeNull();
  });

  it("keeps a song scanned twice as one, as the second scan found it", async () => {
    const { db, store, artist, album } = await aStoreWithAnAlbum();
    const song = aTrackRow({ albumId: album.id, path: "/music/a.flac", artistIds: [artist.id] });

    await store.keepTrack(song);
    await store.keepTrack({ ...song, title: "Renamed", trackNumber: 2 });

    const items = await db.select().from(mediaItem).where(eq(mediaItem.libraryId, "music"));
    const tracks = await db.select().from(musicTrack);
    const credits = await db.select().from(musicTrackArtist);

    expect(items.map((item) => item.title)).toEqual(["Renamed"]);
    expect(tracks.map((track) => [track.mediaItemId, track.trackNumber])).toEqual([
      [items[0]?.id, 2],
    ]);
    expect(credits.map((credit) => credit.artistId)).toEqual([artist.id]);
  });

  it("keeps the words found on the web through a rescan that finds none", async () => {
    const { db, store, artist, album } = await aStoreWithAnAlbum();
    const song = aTrackRow({ albumId: album.id, path: "/music/a.flac", artistIds: [artist.id] });

    await store.keepTrack(song);
    await db.update(musicTrack).set({ lyrics: "Found", lyricsLookedUpAt: new Date() });
    await store.keepTrack(song);

    const [track] = await db.select().from(musicTrack);

    expect(track?.lyrics).toBe("Found");
  });

  it("says whether an album was there to correct, or to forget the correction of", async () => {
    const { store, album } = await aStoreWithAnAlbum();

    await expect(store.correctAlbum(album.id, "group", null)).resolves.toBe(true);
    await expect(store.correctAlbum("nothing", "group", null)).resolves.toBe(false);
    await expect(store.forgetAlbumCorrection(album.id)).resolves.toBe(true);
    await expect(store.forgetAlbumCorrection("nothing")).resolves.toBe(false);
  });

  it("counts the songs removed by their paths", async () => {
    const { store, artist, album } = await aStoreWithAnAlbum();

    await store.keepTrack(
      aTrackRow({ albumId: album.id, path: "/music/a.flac", artistIds: [artist.id] }),
    );
    await store.keepTrack(
      aTrackRow({ albumId: album.id, path: "/music/b.flac", artistIds: [artist.id] }),
    );

    await expect(store.removeByPaths("music", ["/music/a.flac", "/music/gone.flac"])).resolves.toBe(
      1,
    );
    await expect(store.removeByPaths("music", [])).resolves.toBe(0);
  });

  it("sets a song aside without forgetting its album, finds it again, and lists those long gone", async () => {
    const { db, store, artist, album } = await aStoreWithAnAlbum();
    const first = new Date("2026-09-01T00:00:00.000Z");

    await store.keepTrack(
      aTrackRow({ albumId: album.id, path: "/music/a.flac", artistIds: [artist.id] }),
    );
    await store.setAside("music", ["/music/a.flac"], first);
    await store.setAside("music", ["/music/a.flac"], new Date("2026-10-20T00:00:00.000Z"));
    await store.prune("music");

    await expect(db.select({ albumId: musicTrack.albumId }).from(musicTrack)).resolves.toEqual([
      { albumId: album.id },
    ]);
    await expect(
      store.listMissingSince("music", new Date("2026-09-02T00:00:00.000Z")),
    ).resolves.toEqual(["/music/a.flac"]);

    await store.markFound("music", ["/music/a.flac"]);

    await expect(
      store.listMissingSince("music", new Date("2026-10-23T00:00:00.000Z")),
    ).resolves.toEqual([]);
  });

  it("names the first artist credited on a song still wanting its words", async () => {
    const { store, artist, album } = await aStoreWithAnAlbum();
    const guest = await store.keepArtist("music", "Guest", null);

    await store.keepTrack(
      aTrackRow({ albumId: album.id, path: "/music/a.flac", artistIds: [artist.id, guest.id] }),
    );
    await store.keepTrack(
      aTrackRow({
        albumId: album.id,
        path: "/music/b.flac",
        artistIds: [guest.id],
        title: "Guested",
      }),
    );

    const wanting = await store.songsWithoutLyrics("music", false);

    expect(wanting.map((song) => [song.title, song.artistName]).sort()).toEqual([
      ["A Song", "Low"],
      ["Guested", "Guest"],
    ]);
  });

  it("keeps the loudness a song’s tags say", async () => {
    const { db, store, artist, album } = await aStoreWithAnAlbum();
    const loudness = { trackGainDb: -7, trackPeak: 0.98, albumGainDb: -6, albumPeak: 1 };

    await store.keepTrack(
      aTrackRow({ albumId: album.id, artistIds: [artist.id], path: "/music/a.flac", loudness }),
    );

    const [kept] = await db.select().from(musicTrack);

    expect(kept).toMatchObject(loudness);
  });

  it("keeps a measurement through a scan of the same file, and forgets it once the file changes", async () => {
    const { db, store, artist, album } = await aStoreWithAnAlbum();
    const row = aTrackRow({
      albumId: album.id,
      artistIds: [artist.id],
      path: "/music/a.flac",
      modifiedAtMs: 1,
    });

    await store.keepTrack(row);
    await db.update(musicTrack).set({ trackGainDb: -5, loudnessTriedAt: new Date() });
    await store.keepTrack(row);

    expect((await db.select().from(musicTrack))[0]?.trackGainDb).toBe(-5);

    await store.keepTrack({ ...row, modifiedAtMs: 2 });

    expect((await db.select().from(musicTrack))[0]).toMatchObject({
      trackGainDb: null,
      loudnessTriedAt: null,
    });
  });
});
