import { isStillThere } from "@ValenceServer/visibility/isStillThere";
import { randomUUID } from "node:crypto";
import { and, desc, eq, gte, inArray, isNull, lt, sql } from "drizzle-orm";
import { countAffected } from "@ValenceDatabase/countAffected";
import { watchHistory, watchTally, mediaItem, viewerProfile } from "#dialect/Schema";
import { upsert } from "@ValenceDatabase/upsert";
import { incoming } from "@ValenceDatabase/incoming";
import { decideViewing } from "@ValenceServer/history/decideViewing";
import { createSittingTally } from "@ValenceServer/history/createSittingTally";
import type { AnyValenceDatabase } from "#dialect/AnyValenceDatabase";
import type { HistoryService, Viewing } from "@ValenceServer/history/HistoryService";
import { visibleToViewer } from "@ValenceServer/visibility/visibleToViewer";
import { summariseViewings } from "@ValenceServer/history/summariseViewings";
import { tallyViewings } from "@ValenceServer/history/tallyViewings";

const TALLIES_AT_ONCE = 500;

type Row = {
  id: string;
  mediaItemId: string;
  title: string | null;
  seriesTitle: string | null;
  seriesId: string | null;
  seasonNumber: number | null;
  episodeNumber: number | null;
  startedAt: Date;
  lastWatchedAt: Date;
  secondsWatched: number;
  isFinished: boolean;
};

/**
 * Turns a viewing row into what the contract carries, which is chiefly a matter of writing its
 * timestamps as strings.
 *
 * @param row - The row as stored.
 * @returns The viewing, as the API describes one.
 */
const shown = (row: Row): Viewing => ({
  id: row.id,
  mediaItemId: row.mediaItemId,
  title: row.title,
  seriesTitle: row.seriesTitle,
  seriesId: row.seriesId,
  seasonNumber: row.seasonNumber,
  episodeNumber: row.episodeNumber,
  startedAt: row.startedAt.toISOString(),
  lastWatchedAt: row.lastWatchedAt.toISOString(),
  secondsWatched: row.secondsWatched,
  isFinished: row.isFinished,
});

/**
 * What each profile has actually watched and when, held in Postgres — one entry per viewing rather
 * than per report, so an evening's watching reads as an evening rather than as hundreds of ticks.
 *
 * @param db - The database to read and write.
 * @returns The history service.
 */
const createDatabaseHistoryService = (db: AnyValenceDatabase): HistoryService => {
  /**
   * Reads one viewing back after it was written, since not every database hands the row back from
   * the write itself.
   *
   * @param id - The viewing.
   * @returns The viewing as the contract carries it, or null where it has gone.
   */
  const readViewing = async (id: string): Promise<Viewing | null> => {
    const [row] = await db.select().from(watchHistory).where(eq(watchHistory.id, id));

    return row === undefined
      ? null
      : shown({
          ...row,
          title: null,
          seriesTitle: null,
          seriesId: null,
          seasonNumber: null,
          episodeNumber: null,
        });
  };

  const tally = createSittingTally();

  return {
    record: async (profileId, mediaItemId, seen) => {
      const [open] = await db
        .select({
          id: watchHistory.id,
          mediaItemId: watchHistory.mediaItemId,
          startedAt: watchHistory.startedAt,
          lastWatchedAt: watchHistory.lastWatchedAt,
          secondsWatched: watchHistory.secondsWatched,
          isFinished: watchHistory.isFinished,
        })
        .from(watchHistory)
        .where(
          and(eq(watchHistory.profileId, profileId), eq(watchHistory.mediaItemId, mediaItemId)),
        )
        .orderBy(desc(watchHistory.lastWatchedAt))
        .limit(1);

      const sitting = `${profileId}:${mediaItemId}`;
      const decided = decideViewing(
        open === undefined
          ? null
          : {
              id: open.id,
              lastWatchedAt: open.lastWatchedAt,
              secondsWatched: open.secondsWatched,
              isFinished: open.isFinished,
            },
        { ...seen, secondsBefore: tally.read(sitting, seen.at) },
      );

      if (decided.kind === "ignore") {
        tally.keep(sitting, seen.at, tally.read(sitting, seen.at) + seen.secondsWatched);

        return null;
      }

      tally.forget(sitting);

      if (decided.kind === "extend") {
        await db
          .update(watchHistory)
          .set({
            secondsWatched: decided.secondsWatched,
            isFinished: decided.isFinished,
            lastWatchedAt: seen.at,
            ...(seen.deviceLabel === undefined ? {} : { deviceLabel: seen.deviceLabel }),
          })
          .where(eq(watchHistory.id, decided.id));

        return readViewing(decided.id);
      }

      const id = randomUUID();

      await db.insert(watchHistory).values({
        id,
        profileId,
        mediaItemId,
        startedAt: seen.at,
        lastWatchedAt: seen.at,
        secondsWatched: decided.secondsWatched,
        isFinished: decided.isFinished,
        deviceLabel: seen.deviceLabel ?? null,
      });

      return readViewing(id);
    },

    list: async (viewer, profileId, options = {}) => {
      const rows = await db
        .select({
          id: watchHistory.id,
          mediaItemId: watchHistory.mediaItemId,
          title: mediaItem.title,
          seriesTitle: mediaItem.seriesTitle,
          seriesId: mediaItem.seriesId,
          seasonNumber: mediaItem.seasonNumber,
          episodeNumber: mediaItem.episodeNumber,
          startedAt: watchHistory.startedAt,
          lastWatchedAt: watchHistory.lastWatchedAt,
          secondsWatched: watchHistory.secondsWatched,
          isFinished: watchHistory.isFinished,
        })
        .from(watchHistory)
        .innerJoin(mediaItem, eq(mediaItem.id, watchHistory.mediaItemId))
        .where(
          and(
            eq(watchHistory.profileId, profileId),
            visibleToViewer(db, viewer, { includesStreamed: true }),
          ),
        )
        .orderBy(desc(watchHistory.lastWatchedAt))
        .limit(options.limit ?? 50)
        .offset(options.offset ?? 0);

      return rows.map(shown);
    },

    summarise: async (viewer, profileId, since) => {
      const viewings = await db
        .select({
          secondsWatched: watchHistory.secondsWatched,
          isFinished: watchHistory.isFinished,
          seriesId: mediaItem.seriesId,
        })
        .from(watchHistory)
        .innerJoin(mediaItem, eq(mediaItem.id, watchHistory.mediaItemId))
        .where(
          and(
            eq(watchHistory.profileId, profileId),
            isNull(mediaItem.extraKind),
            ...(since === null ? [] : [gte(watchHistory.lastWatchedAt, since)]),
            visibleToViewer(db, viewer, { includesStreamed: true }),
          ),
        );

      const tallies =
        since === null
          ? await db
              .select({
                secondsWatched: watchTally.secondsWatched,
                timesFinished: watchTally.timesFinished,
                seriesId: mediaItem.seriesId,
              })
              .from(watchTally)
              .innerJoin(mediaItem, eq(mediaItem.id, watchTally.mediaItemId))
              .where(
                and(
                  eq(watchTally.profileId, profileId),
                  isNull(mediaItem.extraKind),
                  visibleToViewer(db, viewer, { includesStreamed: true }),
                ),
              )
          : [];

      return summariseViewings([
        ...viewings.map((row) => ({
          secondsWatched: row.secondsWatched,
          timesFinished: row.isFinished ? 1 : 0,
          seriesId: row.seriesId,
        })),
        ...tallies,
      ]);
    },

    recent: async (options = {}) => {
      const rows = await db
        .select({
          id: watchHistory.id,
          mediaItemId: watchHistory.mediaItemId,
          title: mediaItem.title,
          seriesTitle: mediaItem.seriesTitle,
          seriesId: mediaItem.seriesId,
          seasonNumber: mediaItem.seasonNumber,
          episodeNumber: mediaItem.episodeNumber,
          startedAt: watchHistory.startedAt,
          lastWatchedAt: watchHistory.lastWatchedAt,
          secondsWatched: watchHistory.secondsWatched,
          isFinished: watchHistory.isFinished,
          profileId: watchHistory.profileId,
          profileName: viewerProfile.name,
          accountId: viewerProfile.userId,
          deviceLabel: watchHistory.deviceLabel,
        })
        .from(watchHistory)
        .innerJoin(mediaItem, and(eq(mediaItem.id, watchHistory.mediaItemId), isStillThere()))
        .leftJoin(viewerProfile, eq(viewerProfile.id, watchHistory.profileId))
        .orderBy(desc(watchHistory.lastWatchedAt))
        .limit(options.limit ?? 100);

      return rows.map((row) => ({
        ...shown(row),
        profileId: row.profileId,
        profileName: row.profileName,
        accountId: row.accountId,
        deviceLabel: row.deviceLabel,
      }));
    },

    forget: async (profileId, viewingId) => {
      const gone = await db
        .delete(watchHistory)
        .where(and(eq(watchHistory.id, viewingId), eq(watchHistory.profileId, profileId)));

      return countAffected(gone) > 0;
    },

    prune: (before) =>
      db.transaction(async (tx) => {
        const old = and(lt(watchHistory.lastWatchedAt, before), isNull(watchHistory.importedFrom));
        const viewings = await tx
          .select({
            profileId: watchHistory.profileId,
            mediaItemId: watchHistory.mediaItemId,
            secondsWatched: watchHistory.secondsWatched,
            isFinished: watchHistory.isFinished,
          })
          .from(watchHistory)
          .where(old);
        const tallies = tallyViewings(
          viewings.map(({ isFinished, ...viewing }) => ({
            ...viewing,
            timesFinished: isFinished ? 1 : 0,
          })),
        );

        for (let start = 0; start < tallies.length; start += TALLIES_AT_ONCE) {
          await upsert(tx, watchTally, {
            values: tallies.slice(start, start + TALLIES_AT_ONCE),
            target: [watchTally.profileId, watchTally.mediaItemId],
            set: {
              secondsWatched: sql`${watchTally.secondsWatched} + ${incoming(watchTally.secondsWatched)}`,
              timesFinished: sql`${watchTally.timesFinished} + ${incoming(watchTally.timesFinished)}`,
            },
          });
        }

        return countAffected(await tx.delete(watchHistory).where(old));
      }),

    forgetTitle: async (profileId, mediaItemId) => {
      const [item] = await db
        .select({
          libraryId: mediaItem.libraryId,
          seriesId: mediaItem.seriesId,
          seriesTitle: mediaItem.seriesTitle,
        })
        .from(mediaItem)
        .where(eq(mediaItem.id, mediaItemId));
      const titleItems =
        item === undefined || item.seriesTitle === null
          ? null
          : db
              .select({ id: mediaItem.id })
              .from(mediaItem)
              .where(
                item.seriesId === null
                  ? and(
                      eq(mediaItem.libraryId, item.libraryId),
                      eq(mediaItem.seriesTitle, item.seriesTitle),
                    )
                  : eq(mediaItem.seriesId, item.seriesId),
              );
      /**
       * Narrows a column of items to those of the title being forgotten.
       *
       * @param column - The column naming an item.
       * @returns The condition.
       */
      const inTitle = (column: typeof watchHistory.mediaItemId | typeof watchTally.mediaItemId) =>
        titleItems === null ? eq(column, mediaItemId) : inArray(column, titleItems);

      await db
        .delete(watchTally)
        .where(and(eq(watchTally.profileId, profileId), inTitle(watchTally.mediaItemId)));

      const gone = await db
        .delete(watchHistory)
        .where(and(eq(watchHistory.profileId, profileId), inTitle(watchHistory.mediaItemId)));

      return countAffected(gone);
    },

    forgetAll: async (profileId) => {
      await db.delete(watchTally).where(eq(watchTally.profileId, profileId));

      const gone = await db.delete(watchHistory).where(eq(watchHistory.profileId, profileId));

      return countAffected(gone);
    },
  };
};

export { createDatabaseHistoryService };
