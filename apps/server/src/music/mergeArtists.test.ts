import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import {
  favouriteArtist,
  mediaItem,
  musicAlbum,
  musicArtist,
  musicArtistAlias,
  musicTrack,
  musicTrackArtist,
} from "@ValenceServer/db/Schema";
import { aHousehold } from "@ValenceServer/testing/aHousehold";
import { aTrackRow } from "@ValenceServer/testing/aTrackRow";
import { createDatabaseMusicStore } from "@ValenceServer/music/createDatabaseMusicStore";
import { mergeArtists } from "@ValenceServer/music/mergeArtists";

const STARTING_POSTGRES_MS = 60_000;

/**
 * An album kept for an artist, with the songs given on it.
 *
 * @param store - The music store.
 * @param artistId - Whose album it is.
 * @param title - What it is called.
 * @param songs - Each song's file and the artists it credits.
 * @returns The album's id.
 */
const anAlbum = async (
  store: ReturnType<typeof createDatabaseMusicStore>,
  artistId: string,
  title: string,
  songs: { path: string; artistIds: string[] }[],
): Promise<string> => {
  const album = await store.keepAlbum({
    libraryId: "music",
    artistId,
    title,
    year: null,
    genres: [],
    isCompilation: false,
    musicbrainzId: null,
    releaseGroupMusicbrainzId: null,
  });

  for (const song of songs) {
    await store.keepTrack(aTrackRow({ albumId: album.id, ...song }));
  }

  return album.id;
};

describe("mergeArtists", { timeout: STARTING_POSTGRES_MS }, () => {
  it("moves the other artist’s albums, songs and followers over, then removes them", async () => {
    const { db } = await aHousehold();
    const store = createDatabaseMusicStore(db);
    const kept = await store.keepArtist("music", "Ossian Grey", null);
    const other = await store.keepArtist("music", "O. Grey", "grey-id");

    await anAlbum(store, kept.id, "Shared Title", [
      { path: "/music/a.flac", artistIds: [kept.id] },
    ]);
    await anAlbum(store, other.id, "Shared Title", [
      { path: "/music/b.flac", artistIds: [other.id] },
    ]);
    await anAlbum(store, other.id, "Grey Only", [
      { path: "/music/c.flac", artistIds: [other.id, kept.id] },
    ]);
    await db.insert(favouriteArtist).values({ profileId: "pat", artistId: other.id });

    await expect(mergeArtists(db, kept.id, [other.id])).resolves.toBe(true);

    const albums = await db
      .select({ title: musicAlbum.title, tracks: musicTrack.mediaItemId })
      .from(musicAlbum)
      .innerJoin(musicTrack, eq(musicTrack.albumId, musicAlbum.id))
      .where(eq(musicAlbum.artistId, kept.id));
    const credits = await db
      .select({ path: mediaItem.path })
      .from(musicTrackArtist)
      .innerJoin(mediaItem, eq(mediaItem.id, musicTrackArtist.mediaItemId))
      .where(eq(musicTrackArtist.artistId, kept.id));

    expect(albums.map((album) => album.title).toSorted()).toEqual([
      "Grey Only",
      "Shared Title",
      "Shared Title",
    ]);
    expect(credits.map((credit) => credit.path).toSorted()).toEqual([
      "/music/a.flac",
      "/music/b.flac",
      "/music/c.flac",
    ]);
    await expect(
      db.select().from(favouriteArtist).where(eq(favouriteArtist.artistId, kept.id)),
    ).resolves.toHaveLength(1);
    await expect(
      db.select().from(musicArtist).where(eq(musicArtist.id, other.id)),
    ).resolves.toEqual([]);
    await expect(
      db
        .select({
          name: musicArtistAlias.name,
          musicbrainzId: musicArtistAlias.musicbrainzId,
          artistId: musicArtistAlias.artistId,
        })
        .from(musicArtistAlias),
    ).resolves.toEqual([{ name: "O. Grey", musicbrainzId: "grey-id", artistId: kept.id }]);
  });

  it("files the merged name, and its id, under the artist from then on", async () => {
    const { db } = await aHousehold();
    const store = createDatabaseMusicStore(db);
    const kept = await store.keepArtist("music", "Ossian Grey", "ossian-id");
    const other = await store.keepArtist("music", "O. Grey", "grey-id");

    await mergeArtists(db, kept.id, [other.id]);

    await expect(store.keepArtist("music", "o. grey", null)).resolves.toEqual(kept);
    await expect(store.keepArtist("music", "Grey, O.", "grey-id")).resolves.toEqual(kept);
    await expect(store.listArtistAliases(kept.id)).resolves.toEqual(["O. Grey"]);
  });

  it("passes on the names merged into an artist that is merged in turn", async () => {
    const { db } = await aHousehold();
    const store = createDatabaseMusicStore(db);
    const kept = await store.keepArtist("music", "Ossian Grey", null);
    const middle = await store.keepArtist("music", "O. Grey", null);
    const first = await store.keepArtist("music", "Ossian G.", null);

    await mergeArtists(db, middle.id, [first.id]);
    await mergeArtists(db, kept.id, [middle.id]);

    await expect(store.listArtistAliases(kept.id)).resolves.toEqual(["O. Grey", "Ossian G."]);
  });

  it("takes the other artist’s MusicBrainz id where the one kept has none", async () => {
    const { db } = await aHousehold();
    const store = createDatabaseMusicStore(db);
    const kept = await store.keepArtist("music", "Ossian Grey", null);
    const other = await store.keepArtist("music", "O. Grey", "grey-id");

    await mergeArtists(db, kept.id, [other.id]);

    await expect(
      db
        .select({ musicbrainzId: musicArtist.musicbrainzId })
        .from(musicArtist)
        .where(eq(musicArtist.id, kept.id)),
    ).resolves.toEqual([{ musicbrainzId: "grey-id" }]);
  });

  it("keeps no id from a joint credit, since it belongs to only one of the artists it names", async () => {
    const { db } = await aHousehold();
    const store = createDatabaseMusicStore(db);
    const kept = await store.keepArtist("music", "Another", null);
    const joint = await store.keepArtist("music", "One & Another", "one-id");

    await mergeArtists(db, kept.id, [joint.id]);

    await expect(
      db
        .select({ musicbrainzId: musicArtist.musicbrainzId })
        .from(musicArtist)
        .where(eq(musicArtist.id, kept.id)),
    ).resolves.toEqual([{ musicbrainzId: null }]);
    await expect(
      db.select({ musicbrainzId: musicArtistAlias.musicbrainzId }).from(musicArtistAlias),
    ).resolves.toEqual([{ musicbrainzId: null }]);
  });

  it("merges nothing where an artist is missing, in another library or the one kept", async () => {
    const { db } = await aHousehold();
    const store = createDatabaseMusicStore(db);
    const kept = await store.keepArtist("music", "Ossian Grey", null);
    const elsewhere = await store.keepArtist("films", "O. Grey", null);

    await expect(mergeArtists(db, kept.id, [elsewhere.id])).resolves.toBe(false);
    await expect(mergeArtists(db, kept.id, ["nobody"])).resolves.toBe(false);
    await expect(mergeArtists(db, kept.id, [kept.id])).resolves.toBe(false);
    await expect(mergeArtists(db, "nobody", [kept.id])).resolves.toBe(false);
    await expect(db.select().from(musicArtistAlias)).resolves.toEqual([]);
  });
});
