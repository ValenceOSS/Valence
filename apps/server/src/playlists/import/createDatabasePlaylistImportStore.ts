import { eq } from 'drizzle-orm';
import { PlaylistImportSourceSchema } from '@ValenceContracts/schemas/PlaylistImportSource';
import { upsert } from '@ValenceDatabase/upsert';
import { playlistImport } from '#dialect/Schema';
import type { AnyValenceDatabase } from '#dialect/AnyValenceDatabase';
import type { PlaylistImportStore } from './PlaylistImportStore';

/**
 * Where each playlist kept in step with ListenBrainz or Last.fm came from, and when it was last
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

  keep: async (playlistId, source) => {
    const syncedAt = new Date();

    await upsert(db, playlistImport, {
      values: [{ playlistId, source: JSON.stringify(source), syncedAt }],
      target: [playlistImport.playlistId],
      set: { source: JSON.stringify(source), syncedAt },
    });
  },
});

export { createDatabasePlaylistImportStore };
