import { desc, eq } from 'drizzle-orm';
import { upsert } from '@ValenceDatabase/upsert';
import { musicPlayedFrom } from '#dialect/Schema';
import type { AnyValenceDatabase } from '#dialect/AnyValenceDatabase';
import type { MusicPlayedFromStore } from './MusicPlayedFromStore';

/**
 * Where each profile last started music from — an album, an artist, a playlist, a mix or their liked
 * songs — one row a place, moved to the top each time it is played from again, which is what they
 * played lately is read from rather than from every song heard.
 *
 * Liked songs have no id of their own and are kept under an empty one.
 *
 * @param db - The database.
 * @returns The places played from.
 */
const createDatabaseMusicPlayedFrom = (db: AnyValenceDatabase): MusicPlayedFromStore => ({
  record: async (profileId, from, playedAtMs) => {
    const playedAt = playedAtMs === undefined ? new Date() : new Date(playedAtMs);

    await upsert(db, musicPlayedFrom, {
      values: [{ profileId, kind: from.kind, refId: from.id ?? '', playedAt }],
      target: [musicPlayedFrom.profileId, musicPlayedFrom.kind, musicPlayedFrom.refId],
      set: { playedAt },
    });
  },

  list: async (profileId, limit) => {
    const rows = await db
      .select({ kind: musicPlayedFrom.kind, refId: musicPlayedFrom.refId })
      .from(musicPlayedFrom)
      .where(eq(musicPlayedFrom.profileId, profileId))
      .orderBy(desc(musicPlayedFrom.playedAt))
      .limit(limit);

    return rows.map((row) => ({ kind: row.kind, id: row.refId === '' ? null : row.refId }));
  },
});

export { createDatabaseMusicPlayedFrom };
