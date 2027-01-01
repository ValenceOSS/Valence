import { eq } from "drizzle-orm";
import { PlaylistImportSourceSchema } from "@ValenceContracts/schemas/PlaylistImportSource";
import { upsert } from "@ValenceDatabase/upsert";
import { playlistImport } from "@ValenceServer/db/Schema";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { PlaylistImportStore } from "@ValenceServer/playlists/import/PlaylistImportStore";

/**
 * Where each playlist kept in step with a catalogue, ListenBrainz or Last.fm came from, and when it was last
 * brought up to date, kept in the database.
 *
 * @param db - The database to read and write.
 * @returns The store.
 */
const createDatabasePlaylistImportStore = (db: AnyValenceDatabase): PlaylistImportStore => ({
  read: async (playlistId) => {
    const [row] = await db
      .select()
      .from(playlistImport)
      .where(eq(playlistImport.playlistId, playlistId))
      .limit(1);
    const source =
      row === undefined ? null : PlaylistImportSourceSchema.safeParse(JSON.parse(row.source));

    return row === undefined || source === null || !source.success
      ? null
      : { source: source.data, syncedAt: row.syncedAt };
  },

  keep: async (playlistId, source, isFollowed = true) => {
    const syncedAt = new Date();

    await upsert(db, playlistImport, {
      values: [{ playlistId, source: JSON.stringify(source), syncedAt, isFollowed }],
      target: [playlistImport.playlistId],
      set: { source: JSON.stringify(source), syncedAt },
    });
  },

  follow: async (playlistId) => {
    await db
      .update(playlistImport)
      .set({ isFollowed: true })
      .where(eq(playlistImport.playlistId, playlistId));
  },

  playlistsFrom: async (source) =>
    (
      await db
        .select({ playlistId: playlistImport.playlistId })
        .from(playlistImport)
        .where(eq(playlistImport.source, JSON.stringify(source)))
    ).map((row) => row.playlistId),
});

export { createDatabasePlaylistImportStore };
