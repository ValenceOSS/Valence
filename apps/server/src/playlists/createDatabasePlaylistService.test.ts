import { mkdtemp, readFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { favourite, mediaItem } from "@ValenceServer/db/Schema";
import { createDatabaseMusicService } from "@ValenceServer/music/createDatabaseMusicService";
import { createDatabaseMusicStore } from "@ValenceServer/music/createDatabaseMusicStore";
import { aHousehold } from "@ValenceServer/testing/aHousehold";
import { aTrackRow } from "@ValenceServer/testing/aTrackRow";
import { createDatabasePlaylistService } from "@ValenceServer/playlists/createDatabasePlaylistService";

const STARTING_POSTGRES_MS = 60_000;

const EVERY_SONG = { rules: [], order: "title" as const, limit: null };

/**
 * A household with a film and two songs, only one of whose albums has a cover, and Pat's playlist
 * holding all three.
 *
 * @returns The playlist service, the database, Pat watching, the playlist and the covered album.
 */
const aPlaylist = async (artworkDirectory = "/artwork") => {
  const { db, viewer } = await aHousehold();
  const store = createDatabaseMusicStore(db);
  const artist = await store.keepArtist("music", "Low", null);
  const album = async (title: string) =>
    (
      await store.keepAlbum({
        libraryId: "music",
        artistId: artist.id,
        title,
        year: null,
        genres: [],
        isCompilation: false,
        musicbrainzId: null,
        releaseGroupMusicbrainzId: null,
      })
    ).id;
  const covered = await album("Covered");
  const bare = await album("Bare");

  await store.setAlbumArtwork(covered, "/art/covered.jpg");
  await store.keepTrack(aTrackRow({ albumId: covered, artistIds: [artist.id], path: "/music/a" }));
  await store.keepTrack(aTrackRow({ albumId: bare, artistIds: [artist.id], path: "/music/b" }));

  const songs = await db
    .select({ id: mediaItem.id })
    .from(mediaItem)
    .where(eq(mediaItem.libraryId, "music"));
  const clock = { now: 0 };
  const playlists = createDatabasePlaylistService(
    db,
    createDatabaseMusicService(db),
    artworkDirectory,
    () => clock.now,
  );
  const made = await playlists.create(viewer, {
    name: "Evening",
    mediaItemIds: ["film", ...songs.map((song) => song.id)],
  });

  return { db, viewer, playlists, store, artist, bare, id: made?.id ?? "", covered, clock };
};

describe("createDatabasePlaylistService", { timeout: STARTING_POSTGRES_MS }, () => {
  it("keeps a cover as it came, and hands out a cleaned copy carrying nothing about the camera", async () => {
    const folder = await mkdtemp(join(tmpdir(), "valence-playlist-covers-"));
    const { playlists, viewer, id } = await aPlaylist(folder);
    const cover = new Uint8Array(
      await sharp({ create: { width: 8, height: 8, channels: 3, background: "#3a8ee8" } })
        .withExif({ IFD0: { Make: "A camera" } })
        .jpeg()
        .toBuffer(),
    );

    await expect(
      playlists.saveArtwork(viewer, id, { body: cover, contentType: "image/jpeg" }),
    ).resolves.toBeNull();

    const [kept] = await readdir(join(folder, "originals"));
    const read = await playlists.readArtwork(viewer, id);

    expect(await readFile(join(folder, "originals", kept ?? ""))).toEqual(Buffer.from(cover));
    expect(read?.contentType).toBe("image/webp");
    expect((await sharp(read?.body).metadata()).exif).toBeUndefined();

    await expect(playlists.dropArtwork(viewer, id)).resolves.toBe(true);
    expect(await readdir(join(folder, "originals"))).toEqual([]);
    expect(await readdir(join(folder, "processed"))).toEqual([]);
  });

  it("tallies its entries and their length as numbers, tiled with only the covered albums", async () => {
    const { viewer, playlists, id, covered } = await aPlaylist();

    const [summary] = await playlists.list(viewer);

    expect(summary).toMatchObject({
      id,
      entryCount: 3,
      lostCount: 0,
      missingCount: 0,
      durationSeconds: 5400 + 240 + 240,
      artworkAlbumIds: [covered],
    });
  });

  it("counts the entries whose media has gone", async () => {
    const { db, viewer, playlists } = await aPlaylist();

    await db.delete(mediaItem).where(eq(mediaItem.id, "film"));

    const [summary] = await playlists.list(viewer);

    expect(summary).toMatchObject({
      entryCount: 2,
      lostCount: 1,
      missingCount: 0,
      durationSeconds: 480,
    });
  });

  it("says whether there was an entry to drop", async () => {
    const { viewer, playlists, id } = await aPlaylist();
    const read = await playlists.read(viewer, id);
    const entryId = read?.entries[0]?.id ?? "";

    await expect(playlists.drop(viewer, id, entryId)).resolves.toBe(true);
    await expect(playlists.drop(viewer, id, entryId)).resolves.toBe(false);
  });

  it("drops many entries at once, only from a playlist of theirs that doesn’t fill itself", async () => {
    const { viewer, playlists, id } = await aPlaylist();
    const entries = (await playlists.read(viewer, id))?.entries ?? [];
    const made = await playlists.create(viewer, { name: "Every song", rules: EVERY_SONG });

    await expect(
      playlists.dropMany(viewer, id, [...entries.map((entry) => entry.id), "gone"]),
    ).resolves.toBe(entries.length);
    await expect(playlists.read(viewer, id)).resolves.toMatchObject({ entries: [] });
    await expect(playlists.dropMany(viewer, id, [])).resolves.toBe(0);
    await expect(
      playlists.dropMany({ ...viewer, profileId: "sam" }, id, ["x"]),
    ).resolves.toBeNull();
    await expect(playlists.dropMany(viewer, made?.id ?? "", ["x"])).resolves.toBeNull();
  });

  it("keeps a song the library does not have in its place, the kind of record it is on and its length, counted apart from what has gone", async () => {
    const { db, viewer, playlists, id } = await aPlaylist();

    await playlists.add(viewer, id, [
      { title: "Nowhere Yet", artist: "Low", album: null, releaseId: null },
      {
        title: "Far Off",
        artist: "Low",
        album: "Distant",
        releaseId: "959621bf-6536-4f37-a60d-148168d98700",
      },
      {
        title: "Echo",
        artist: "Low",
        album: "Echo",
        releaseId: null,
        albumType: "single",
        seconds: 215,
      },
    ]);
    await db.delete(mediaItem).where(eq(mediaItem.id, "film"));

    const [summary] = await playlists.list(viewer);
    const read = await playlists.read(viewer, id);

    expect(summary).toMatchObject({ entryCount: 2, lostCount: 1, missingCount: 3 });
    expect(read?.entries.map((entry) => [entry.item?.title ?? null, entry.missing])).toEqual([
      [null, null],
      ["A Song", null],
      ["A Song", null],
      [
        null,
        {
          title: "Nowhere Yet",
          artist: "Low",
          album: null,
          releaseId: null,
          albumType: null,
          seconds: null,
          coverUrl: "/api/music/catalogue/named-covers?title=Nowhere+Yet&artist=Low",
          previewUrl: "/api/music/catalogue/named-previews?title=Nowhere+Yet&artist=Low",
        },
      ],
      [
        null,
        {
          title: "Far Off",
          artist: "Low",
          album: "Distant",
          releaseId: "959621bf-6536-4f37-a60d-148168d98700",
          albumType: null,
          seconds: null,
          coverUrl:
            "/api/music/catalogue/release-covers/959621bf-6536-4f37-a60d-148168d98700?title=Distant&artist=Low",
          previewUrl: "/api/music/catalogue/named-previews?title=Far+Off&artist=Low&album=Distant",
        },
      ],
      [
        null,
        {
          title: "Echo",
          artist: "Low",
          album: "Echo",
          releaseId: null,
          albumType: "single",
          seconds: 215,
          coverUrl: "/api/music/catalogue/named-covers?title=Echo&artist=Low&type=single",
          previewUrl: "/api/music/catalogue/named-previews?title=Echo&artist=Low&album=Echo",
        },
      ],
    ]);
  });

  it("links a missing song to a track by hand, remembers it, and unlinks it again", async () => {
    const { db, viewer, playlists, id } = await aPlaylist();
    const [song] = await db
      .select({ id: mediaItem.id })
      .from(mediaItem)
      .where(eq(mediaItem.libraryId, "music"))
      .limit(1);

    await playlists.add(viewer, id, [
      { title: "Not Its Name", artist: "Someone Else", album: null, releaseId: null },
    ]);

    const missing = (await playlists.read(viewer, id))?.entries.at(-1);

    expect(await playlists.link(viewer, id, missing?.id ?? "", song?.id ?? "")).toBe(true);
    expect((await playlists.read(viewer, id))?.entries.at(-1)?.item?.id).toBe(song?.id);
    await expect(
      playlists.findSongs(viewer, [{ title: "not its name", artist: "SOMEONE ELSE", album: null }]),
    ).resolves.toEqual([song?.id]);

    expect(await playlists.unlink(viewer, id, missing?.id ?? "")).toBe(true);
    await expect(
      playlists.findSongs(viewer, [{ title: "Not Its Name", artist: "Someone Else", album: null }]),
    ).resolves.toEqual([null]);
  });

  it("fills a missing song in where it stands once the library has it, for its owner", async () => {
    const { viewer, playlists, store, artist, bare, id } = await aPlaylist();

    await playlists.add(viewer, id, [
      { title: "later arrival", artist: "LOW", album: "Bare", releaseId: null },
      { title: "Still Away", artist: "Low", album: null, releaseId: null },
    ]);
    await store.keepTrack(
      aTrackRow({
        albumId: bare,
        artistIds: [artist.id],
        path: "/music/c",
        title: "Later Arrival",
      }),
    );

    const read = await playlists.read(viewer, id);

    expect(read?.entries.map((entry) => entry.item?.title ?? entry.missing?.title)).toEqual([
      "A Film",
      "A Song",
      "A Song",
      "Later Arrival",
      "Still Away",
    ]);
    expect(read?.playlist.missingCount).toBe(1);
  });

  it("looks for missing songs again once the library has changed, checking every half minute", async () => {
    const { viewer, playlists, store, artist, bare, id, clock } = await aPlaylist();

    await playlists.add(viewer, id, [
      { title: "Later Arrival", artist: "Low", album: null, releaseId: null },
    ]);
    await playlists.read(viewer, id);
    await store.keepTrack(
      aTrackRow({
        albumId: bare,
        artistIds: [artist.id],
        path: "/music/c",
        title: "Later Arrival",
      }),
    );

    expect((await playlists.read(viewer, id))?.playlist.missingCount).toBe(1);

    clock.now += 31_000;

    const read = await playlists.read(viewer, id);

    expect(read?.entries.at(-1)?.item?.title).toBe("Later Arrival");
    expect(read?.playlist.missingCount).toBe(0);
  });

  it("looks again when a song in the library is retagged to the one missing", async () => {
    const { db, viewer, playlists, id, clock } = await aPlaylist();

    await playlists.add(viewer, id, [
      { title: "Renamed Later", artist: "Low", album: null, releaseId: null },
    ]);
    await playlists.read(viewer, id);

    const [song] = await db
      .select({ id: mediaItem.id })
      .from(mediaItem)
      .where(eq(mediaItem.libraryId, "music"))
      .limit(1);

    await db
      .update(mediaItem)
      .set({ title: "Renamed Later", modifiedAtMs: Date.now() })
      .where(eq(mediaItem.id, song?.id ?? ""));

    clock.now += 31_000;

    const read = await playlists.read(viewer, id);

    expect(read?.playlist.missingCount).toBe(0);
  });

  it("leaves a missing song missing when somebody else reads the playlist", async () => {
    const { viewer, playlists, store, artist, bare, id } = await aPlaylist();

    await playlists.add(viewer, id, [
      { title: "Later Arrival", artist: "Low", album: null, releaseId: null },
    ]);
    await playlists.update(viewer, id, { isShared: true });
    await store.keepTrack(
      aTrackRow({
        albumId: bare,
        artistIds: [artist.id],
        path: "/music/c",
        title: "Later Arrival",
      }),
    );

    const read = await playlists.read({ ...viewer, profileId: "sam" }, id);

    expect(read?.entries.at(-1)?.missing).toMatchObject({
      title: "Later Arrival",
      artist: "Low",
      album: null,
    });
  });

  it("fills a smart playlist with the songs that keep its rules, and only songs", async () => {
    const { viewer, playlists, covered } = await aPlaylist();
    const made = await playlists.create(viewer, { name: "Every song", rules: EVERY_SONG });

    expect(made).toMatchObject({
      isSmart: true,
      rules: EVERY_SONG,
      entryCount: 2,
      durationSeconds: 480,
      artworkAlbumIds: [covered],
    });

    const read = await playlists.read(viewer, made?.id ?? "");

    expect(read?.entries.map((entry) => entry.item?.kind)).toEqual(["song", "song"]);
    expect(
      (await playlists.read(viewer, made?.id ?? ""))?.entries.map((entry) => entry.id),
    ).toEqual(read?.entries.map((entry) => entry.id));
  });

  it("adds nothing to a smart playlist, and moves or takes nothing out of it", async () => {
    const { viewer, playlists, id } = await aPlaylist();
    const made = await playlists.create(viewer, { name: "Every song", rules: EVERY_SONG });
    const smart = made?.id ?? "";
    const [entry] = (await playlists.read(viewer, smart))?.entries ?? [];

    await expect(playlists.fillsItself(viewer, smart)).resolves.toBe(true);
    await expect(playlists.fillsItself({ ...viewer, profileId: "sam" }, smart)).resolves.toBe(
      false,
    );
    await expect(playlists.fillsItself(viewer, id)).resolves.toBe(false);
    await expect(playlists.add(viewer, smart, ["film"])).resolves.toBeNull();
    await expect(playlists.move(viewer, smart, entry?.id ?? "", null)).resolves.toBe(false);
    await expect(playlists.drop(viewer, smart, entry?.id ?? "")).resolves.toBe(false);
  });

  it("changes the rules only of a smart playlist", async () => {
    const { viewer, playlists, id } = await aPlaylist();
    const made = await playlists.create(viewer, { name: "Every song", rules: EVERY_SONG });

    await expect(playlists.update(viewer, id, { rules: EVERY_SONG })).resolves.toBeNull();
    await expect(
      playlists.update(viewer, made?.id ?? "", { rules: { ...EVERY_SONG, limit: 1 } }),
    ).resolves.toMatchObject({ entryCount: 1, rules: { limit: 1 } });
  });

  it("fills a shared smart playlist from its owner’s listening, for whoever reads it", async () => {
    const { db, viewer, playlists } = await aPlaylist();
    const songs = await db
      .select({ id: mediaItem.id })
      .from(mediaItem)
      .where(eq(mediaItem.libraryId, "music"));

    await db
      .insert(favourite)
      .values({ id: "f1", profileId: "pat", mediaItemId: songs[0]?.id ?? "" });

    const made = await playlists.create(viewer, {
      name: "Liked",
      rules: { ...EVERY_SONG, rules: [{ kind: "liked", is: true }] },
    });

    await playlists.update(viewer, made?.id ?? "", { isShared: true });

    const read = await playlists.read({ ...viewer, profileId: "sam" }, made?.id ?? "");

    expect(read?.entries.map((entry) => entry.item?.id)).toEqual([songs[0]?.id]);
  });
});
