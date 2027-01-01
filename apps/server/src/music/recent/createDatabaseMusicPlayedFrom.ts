import { and, desc, eq, lt } from "drizzle-orm";
import { upsert } from "@ValenceDatabase/upsert";
import { musicPlayedFrom } from "@ValenceServer/db/Schema";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { MusicPlayedFromStore } from "@ValenceServer/music/recent/MusicPlayedFromStore";

const MOST_KEPT = 200;

/**
 * Where each profile last started music from — an album, an artist, a playlist, a mix or their liked
 * songs, which are kept under no id of their own — one row a place moved to the top when played
 * from again, the two hundred latest kept.
 *
 * @param db - The database.
 * @returns The places played from.
 */
const createDatabaseMusicPlayedFrom = (db: AnyValenceDatabase): MusicPlayedFromStore => ({
  record: async (profileId, from, playedAtMs) => {
    const playedAt = playedAtMs === undefined ? new Date() : new Date(playedAtMs);

    await upsert(db, musicPlayedFrom, {
      values: [
        {
          profileId,
          kind: from.kind,
          refId: from.kind === "liked" ? "" : (from.id ?? ""),
          playedAt,
        },
      ],
      target: [musicPlayedFrom.profileId, musicPlayedFrom.kind, musicPlayedFrom.refId],
      set: { playedAt },
    });

    const [oldestKept] = await db
      .select({ playedAt: musicPlayedFrom.playedAt })
      .from(musicPlayedFrom)
      .where(eq(musicPlayedFrom.profileId, profileId))
      .orderBy(desc(musicPlayedFrom.playedAt))
      .limit(1)
      .offset(MOST_KEPT - 1);

    if (oldestKept !== undefined) {
      await db
        .delete(musicPlayedFrom)
        .where(
          and(
            eq(musicPlayedFrom.profileId, profileId),
            lt(musicPlayedFrom.playedAt, oldestKept.playedAt),
          ),
        );
    }
  },

  list: async (profileId, limit) => {
    const rows = await db
      .select({ kind: musicPlayedFrom.kind, refId: musicPlayedFrom.refId })
      .from(musicPlayedFrom)
      .where(eq(musicPlayedFrom.profileId, profileId))
      .orderBy(desc(musicPlayedFrom.playedAt))
      .limit(limit);

    return rows.map((row) => ({ kind: row.kind, id: row.refId === "" ? null : row.refId }));
  },
});

export { createDatabaseMusicPlayedFrom };
