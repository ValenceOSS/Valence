import { and, eq } from "drizzle-orm";
import { AUDIOBOOK_FOLLOW_KINDS } from "@ValenceContracts/constants/AUDIOBOOK_FOLLOW_KINDS";
import { AUDIOBOOK_HIDDEN_KINDS } from "@ValenceContracts/constants/AUDIOBOOK_HIDDEN_KINDS";
import { incoming } from "@ValenceDatabase/incoming";
import { upsert } from "@ValenceDatabase/upsert";
import { audiobookFollow, audiobookHidden, audiobookSeriesSeen } from "@ValenceServer/db/Schema";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { AudiobookPreferenceStore } from "@ValenceServer/books/discover/AudiobookPreferenceStore";

/**
 * The series and authors each profile follows, the books, authors, narrators and genres it does not
 * want suggested, and each followed series' books as they were last seen, kept in the database.
 *
 * @param db - The database to read and write.
 * @returns The store.
 */
const createDatabaseAudiobookPreferenceStore = (
  db: AnyValenceDatabase,
): AudiobookPreferenceStore => ({
  read: async (profileId) => {
    const [follows, hidden] = await Promise.all([
      db.select().from(audiobookFollow).where(eq(audiobookFollow.profileId, profileId)),
      db.select().from(audiobookHidden).where(eq(audiobookHidden.profileId, profileId)),
    ]);

    return {
      follows: follows.flatMap(({ kind, key, name }) => {
        const known = AUDIOBOOK_FOLLOW_KINDS.find((one) => one === kind);

        return known === undefined ? [] : [{ kind: known, key, name }];
      }),
      hidden: hidden.flatMap(({ kind, key, name }) => {
        const known = AUDIOBOOK_HIDDEN_KINDS.find((one) => one === kind);

        return known === undefined ? [] : [{ kind: known, key, name }];
      }),
    };
  },

  follow: async (profileId, { kind, key, name }) => {
    await upsert(db, audiobookFollow, {
      values: [{ profileId, kind, key, name, followedAt: new Date() }],
      target: [audiobookFollow.profileId, audiobookFollow.kind, audiobookFollow.key],
      set: { name },
    });
  },

  unfollow: async (profileId, kind, key) => {
    await db
      .delete(audiobookFollow)
      .where(
        and(
          eq(audiobookFollow.profileId, profileId),
          eq(audiobookFollow.kind, kind),
          eq(audiobookFollow.key, key),
        ),
      );
  },

  hide: async (profileId, { kind, key, name }) => {
    await upsert(db, audiobookHidden, {
      values: [{ profileId, kind, key, name, hiddenAt: new Date() }],
      target: [audiobookHidden.profileId, audiobookHidden.kind, audiobookHidden.key],
      set: { name },
    });
  },

  unhide: async (profileId, kind, key) => {
    await db
      .delete(audiobookHidden)
      .where(
        and(
          eq(audiobookHidden.profileId, profileId),
          eq(audiobookHidden.kind, kind),
          eq(audiobookHidden.key, key),
        ),
      );
  },

  followedSeries: async () => {
    const rows = await db
      .select({ key: audiobookFollow.key, name: audiobookFollow.name })
      .from(audiobookFollow)
      .where(eq(audiobookFollow.kind, "series"));

    return [...new Map(rows.map((row) => [row.key, row.name])).entries()].map(
      ([seriesAsin, name]) => ({ seriesAsin, name }),
    );
  },

  seen: async (seriesAsin) =>
    new Map(
      (
        await db
          .select({ asin: audiobookSeriesSeen.asin, releaseDate: audiobookSeriesSeen.releaseDate })
          .from(audiobookSeriesSeen)
          .where(eq(audiobookSeriesSeen.seriesAsin, seriesAsin))
      ).map((row) => [row.asin, row.releaseDate]),
    ),

  see: async (seriesAsin, books) => {
    if (books.length === 0) {
      return;
    }

    await upsert(db, audiobookSeriesSeen, {
      values: books.map((book) => ({
        seriesAsin,
        asin: book.asin,
        releaseDate: book.releaseDate,
        seenAt: new Date(),
      })),
      target: [audiobookSeriesSeen.seriesAsin, audiobookSeriesSeen.asin],
      set: { releaseDate: incoming(audiobookSeriesSeen.releaseDate) },
    });
  },
});

export { createDatabaseAudiobookPreferenceStore };
