import { isNotExcluded } from "@ValenceServer/visibility/isNotExcluded";
import { countAffected } from "@ValenceDatabase/countAffected";
import { upsert } from "@ValenceDatabase/upsert";
import { randomUUID } from "node:crypto";
import { and, count, desc, eq, isNull, or } from "drizzle-orm";
import {
  book,
  mediaItem,
  series,
  share,
  shareVisit,
  user,
  viewerProfile,
} from "@ValenceServer/db/Schema";
import { coverEpisodesOf } from "@ValenceServer/library/coverEpisodesOf";
import { isShareLive } from "@ValenceContracts/schemas/Share";
import { hashShareToken, makeShareToken } from "@ValenceServer/sharing/shareToken";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { AdminShare, Share, ShareKind } from "@ValenceContracts/schemas/Share";
import type { ResolvedShare, ShareService } from "@ValenceServer/sharing/ShareService";
import { t } from "@ValenceI18n/t";

const LIMIT = 500;

const GONE = t("server.sharing.databaseShareService.somethingNoLongerHere");

/**
 * Reads a stored kind back as one Valence recognises, so a row written by a later version does not
 * arrive as a share of some kind this code has never heard of.
 *
 * @param stored - The kind as the column holds it.
 * @returns The kind, or null where it is not one.
 */
const readKind = (stored: string): ShareKind | null =>
  stored === "item" || stored === "series" || stored === "book" ? stored : null;

/**
 * The columns every listing reads: the link, how far it has been used, and what it points at.
 *
 * The count is asked for with `$count` rather than written out as a correlated subquery, because
 * Drizzle omits table qualifiers in a select over one table: a hand-written
 * `where "shareId" = "id"` then resolves both names against the subquery's own table rather than
 * the share outside it, and counts nothing at all. It is right by accident in a query that
 * happens to join, which is exactly how it stayed wrong in one listing and not the other.
 *
 * The title is joined rather than looked up per row. A listing that asked what each link pointed at
 * one link at a time cost a query per row, and the links somebody has withdrawn count towards that
 * as much as the ones still working — so a household that shares a lot paid for its whole history
 * every time the page opened.
 *
 * @param db - The database, which is what knows how to build the count.
 * @returns The selection both listings read.
 */
const columnsFor = (db: AnyValenceDatabase) => ({
  id: share.id,
  kind: share.kind,
  mediaItemId: share.mediaItemId,
  seriesId: share.seriesId,
  bookId: share.bookId,
  createdAt: share.createdAt,
  expiresAt: share.expiresAt,
  viewCap: share.viewCap,
  revokedAt: share.revokedAt,
  views: db.$count(shareVisit, eq(shareVisit.shareId, share.id)),
  itemTitle: mediaItem.title,
  itemSeriesTitle: mediaItem.seriesTitle,
  itemSeasonNumber: mediaItem.seasonNumber,
  itemEpisodeNumber: mediaItem.episodeNumber,
  seriesTitle: series.title,
  bookTitle: book.title,
});

type ShareRow = {
  id: string;
  kind: string;
  mediaItemId: string | null;
  seriesId: string | null;
  bookId: string | null;
  createdAt: Date;
  expiresAt: Date | null;
  viewCap: number | null;
  revokedAt: Date | null;
  views: number;
  itemTitle: string | null;
  itemSeasonNumber: number | null;
  itemEpisodeNumber: number | null;
  itemSeriesTitle: string | null;
  seriesTitle: string | null;
  bookTitle: string | null;
};

/**
 * The links somebody has handed out, held in Postgres. Tokens are stored hashed and never read
 * back — resolving a link hashes what arrived and looks for the match, so a copy of the database is
 * not a set of working keys to the library.
 *
 * @param db - The database to read and write.
 * @returns The share service.
 */
const createDatabaseShareService = (db: AnyValenceDatabase): ShareService => {
  const COLUMNS = columnsFor(db);

  const admitting = new Map<string, Promise<void>>();

  const hasJoined = async (shareId: string, joiner: string): Promise<boolean> => {
    const rows = await db
      .select({ id: shareVisit.id })
      .from(shareVisit)
      .where(and(eq(shareVisit.shareId, shareId), eq(shareVisit.joiner, joiner)))
      .limit(1);

    return rows.length > 0;
  };

  const countViews = async (shareId: string): Promise<number> => {
    const [found] = await db
      .select({ howMany: count() })
      .from(shareVisit)
      .where(eq(shareVisit.shareId, shareId));

    return found?.howMany ?? 0;
  };

  /**
   * Says which episode a share of one file is for, so it can be told apart from the rest of its
   * series.
   *
   * @param mediaId - The file shared.
   * @returns Its season, number and title, or nothing when it is not an episode.
   */
  const episodeOf = async (mediaId: string): Promise<Share["episode"]> => {
    const rows = await db
      .select({
        seriesTitle: mediaItem.seriesTitle,
        seasonNumber: mediaItem.seasonNumber,
        episodeNumber: mediaItem.episodeNumber,
        title: mediaItem.title,
      })
      .from(mediaItem)
      .where(eq(mediaItem.id, mediaId))
      .limit(1);

    const row = rows[0];

    return row === undefined || row.seriesTitle === null
      ? null
      : { seasonNumber: row.seasonNumber, episodeNumber: row.episodeNumber, title: row.title };
  };

  /**
   * What to call whoever made a link.
   *
   * A guest is listed on the dashboard as somebody's guest, and this is the somebody. The account
   * rather than a profile, because a link belongs to an account — `share.createdBy` says so.
   *
   * @param accountId - Who made it.
   * @returns Their name, or nothing where the account is gone.
   */
  const nameOfAccount = async (accountId: string): Promise<string | null> => {
    const rows = await db
      .select({ name: user.name })
      .from(user)
      .where(eq(user.id, accountId))
      .limit(1);

    return rows[0]?.name ?? null;
  };

  const titleOf = async (kind: ShareKind, subjectId: string): Promise<string | null> => {
    if (kind === "series") {
      const rows = await db
        .select({ title: series.title })
        .from(series)
        .where(eq(series.id, subjectId))
        .limit(1);

      return rows[0]?.title ?? null;
    }

    if (kind === "book") {
      const rows = await db
        .select({ title: book.title })
        .from(book)
        .where(eq(book.id, subjectId))
        .limit(1);

      return rows[0]?.title ?? null;
    }

    const rows = await db
      .select({ title: mediaItem.title, seriesTitle: mediaItem.seriesTitle })
      .from(mediaItem)
      .where(eq(mediaItem.id, subjectId))
      .limit(1);

    const row = rows[0];

    return row === undefined ? null : (row.seriesTitle ?? row.title);
  };

  /**
   * Gives each shared programme the episode its poster is served through, read in one go.
   *
   * @param shares - The links, as described.
   * @returns The same links, each programme with its poster's episode.
   */
  const withCovers = async <One extends Share>(shares: One[]): Promise<One[]> => {
    const covers = await coverEpisodesOf(
      db,
      shares.flatMap((one) =>
        one.kind === "series" && one.seriesId !== null ? [one.seriesId] : [],
      ),
    );

    return shares.map((one) =>
      one.kind === "series" && one.seriesId !== null
        ? { ...one, artworkMediaId: covers.get(one.seriesId) ?? null }
        : one,
    );
  };

  const describe = (row: ShareRow, now: Date): Share | null => {
    const kind = readKind(row.kind);
    const subjectId = row.mediaItemId ?? row.seriesId ?? row.bookId;

    if (kind === null || subjectId === null) {
      return null;
    }

    const title =
      kind === "series"
        ? row.seriesTitle
        : kind === "book"
          ? row.bookTitle
          : (row.itemSeriesTitle ?? row.itemTitle);

    return {
      id: row.id,
      kind,
      mediaId: row.mediaItemId,
      seriesId: row.seriesId,
      bookId: row.bookId,
      artworkMediaId: kind === "item" && row.itemTitle !== null ? row.mediaItemId : null,
      title: title ?? GONE,
      episode:
        kind === "item" && row.itemSeriesTitle !== null
          ? {
              seasonNumber: row.itemSeasonNumber,
              episodeNumber: row.itemEpisodeNumber,
              title: row.itemTitle,
            }
          : null,
      createdAt: row.createdAt.toISOString(),
      expiresAt: row.expiresAt === null ? null : row.expiresAt.toISOString(),
      viewCap: row.viewCap,
      views: row.views,
      isRevoked: row.revokedAt !== null,
      isSpent: !isShareLive(
        {
          expiresAt: row.expiresAt,
          viewCap: row.viewCap,
          views: row.views,
          revokedAt: row.revokedAt,
        },
        now,
      ),
    } satisfies Share;
  };

  return {
    create: async (createdBy, asked, profileId) => {
      const subjectId =
        asked.kind === "item"
          ? asked.mediaId
          : asked.kind === "series"
            ? asked.seriesId
            : asked.bookId;

      if (subjectId === undefined) {
        return null;
      }

      const title = await titleOf(asked.kind, subjectId);

      if (title === null) {
        return null;
      }

      const token = makeShareToken();
      const id = randomUUID();
      const createdAt = new Date();
      const expiresAt =
        asked.expiresAt === null || asked.expiresAt === undefined
          ? null
          : new Date(asked.expiresAt);

      await db.insert(share).values({
        id,
        tokenHash: hashShareToken(token),
        kind: asked.kind,
        mediaItemId: asked.kind === "item" ? subjectId : null,
        seriesId: asked.kind === "series" ? subjectId : null,
        bookId: asked.kind === "book" ? subjectId : null,
        createdBy,
        createdByProfileId: profileId,
        createdAt,
        expiresAt,
        viewCap: asked.viewCap ?? null,
        revokedAt: null,
      });

      return {
        id,
        token,
        kind: asked.kind,
        mediaId: asked.kind === "item" ? subjectId : null,
        seriesId: asked.kind === "series" ? subjectId : null,
        bookId: asked.kind === "book" ? subjectId : null,
        artworkMediaId:
          asked.kind === "item"
            ? subjectId
            : asked.kind === "series"
              ? ((await coverEpisodesOf(db, [subjectId])).get(subjectId) ?? null)
              : null,
        title,
        episode: asked.kind === "item" ? await episodeOf(subjectId) : null,
        createdAt: createdAt.toISOString(),
        expiresAt: expiresAt === null ? null : expiresAt.toISOString(),
        viewCap: asked.viewCap ?? null,
        views: 0,
        isRevoked: false,
        isSpent: false,
      };
    },

    list: async (createdBy, onlyProfileId) => {
      const rows = await db
        .select(COLUMNS)
        .from(share)
        .leftJoin(mediaItem, eq(mediaItem.id, share.mediaItemId))
        .leftJoin(series, eq(series.id, share.seriesId))
        .leftJoin(book, eq(book.id, share.bookId))
        .where(
          and(
            eq(share.createdBy, createdBy),
            or(isNull(share.mediaItemId), isNotExcluded()),
            ...(onlyProfileId === null ? [] : [eq(share.createdByProfileId, onlyProfileId)]),
          ),
        )
        .orderBy(desc(share.createdAt))
        .limit(LIMIT);

      const now = new Date();

      return withCovers(rows.map((row) => describe(row, now)).filter((one) => one !== null));
    },

    listEverybody: async () => {
      const rows = await db
        .select({
          ...COLUMNS,
          createdBy: share.createdBy,
          createdByName: user.name,
          createdByProfileName: viewerProfile.name,
        })
        .from(share)
        .innerJoin(user, eq(user.id, share.createdBy))
        .leftJoin(viewerProfile, eq(viewerProfile.id, share.createdByProfileId))
        .leftJoin(mediaItem, eq(mediaItem.id, share.mediaItemId))
        .leftJoin(series, eq(series.id, share.seriesId))
        .leftJoin(book, eq(book.id, share.bookId))
        .orderBy(desc(share.createdAt))
        .limit(LIMIT);

      const now = new Date();

      return withCovers(
        rows
          .map((row) => {
            const one = describe(row, now);

            return one === null
              ? null
              : ({
                  ...one,
                  createdBy: row.createdBy,
                  createdByName: row.createdByName,
                  createdByProfileName: row.createdByProfileName,
                } satisfies AdminShare);
          })
          .filter((one) => one !== null),
      );
    },

    revoke: async (createdBy, shareId, onlyProfileId) => {
      const changed = countAffected(
        await db
          .update(share)
          .set({ revokedAt: new Date() })
          .where(
            and(
              eq(share.id, shareId),
              eq(share.createdBy, createdBy),
              ...(onlyProfileId === null ? [] : [eq(share.createdByProfileId, onlyProfileId)]),
            ),
          ),
      );

      return changed > 0;
    },

    revokeAnybody: async (shareId) => {
      const changed = countAffected(
        await db
          .update(share)
          .set({ revokedAt: new Date() })
          .where(and(eq(share.id, shareId), isNull(share.revokedAt))),
      );

      if (changed === 0) {
        return null;
      }

      const [row] = await db
        .select({
          createdBy: share.createdBy,
          createdByProfileId: share.createdByProfileId,
          kind: share.kind,
          mediaItemId: share.mediaItemId,
          seriesId: share.seriesId,
          bookId: share.bookId,
        })
        .from(share)
        .where(eq(share.id, shareId))
        .limit(1);

      if (row === undefined) {
        return null;
      }

      const kind = readKind(row.kind);
      const subjectId = row.mediaItemId ?? row.seriesId ?? row.bookId;

      const title = kind === null || subjectId === null ? null : await titleOf(kind, subjectId);

      return {
        createdBy: row.createdBy,
        createdByProfileId: row.createdByProfileId,
        title: title ?? GONE,
      };
    },

    resolve: async (token) => {
      const rows = await db
        .select()
        .from(share)
        .where(eq(share.tokenHash, hashShareToken(token)))
        .limit(1);

      const row = rows[0];

      if (row === undefined) {
        return null;
      }

      const kind = readKind(row.kind);
      const subjectId = row.mediaItemId ?? row.seriesId ?? row.bookId;

      if (kind === null || subjectId === null) {
        return null;
      }

      return {
        id: row.id,
        createdBy: row.createdBy,
        createdByName: await nameOfAccount(row.createdBy),
        kind,
        mediaId: row.mediaItemId,
        seriesId: row.seriesId,
        bookId: row.bookId,
        title: (await titleOf(kind, subjectId)) ?? GONE,
        expiresAt: row.expiresAt,
        viewCap: row.viewCap,
        views: await countViews(row.id),
        revokedAt: row.revokedAt,
      } satisfies ResolvedShare;
    },

    hasJoined,

    join: (shareId, joiner, viewCap = null) => {
      const admitted = (admitting.get(shareId) ?? Promise.resolve()).then(async () => {
        if (viewCap !== null && !(await hasJoined(shareId, joiner))) {
          if ((await countViews(shareId)) >= viewCap) {
            return false;
          }
        }

        await upsert(db, shareVisit, {
          values: [
            {
              id: randomUUID(),
              shareId,
              joiner,
              firstSeenAt: new Date(),
              lastSeenAt: new Date(),
            },
          ],
          target: [shareVisit.shareId, shareVisit.joiner],
          set: { lastSeenAt: new Date() },
        });

        return true;
      });

      const settled = admitted.then(
        () => undefined,
        () => undefined,
      );

      admitting.set(shareId, settled);
      void settled.then(() => {
        if (admitting.get(shareId) === settled) {
          admitting.delete(shareId);
        }
      });

      return admitted;
    },
  };
};

export { createDatabaseShareService, columnsFor };
