import { randomUUID } from "node:crypto";
import { and, desc, eq, inArray, lte } from "drizzle-orm";
import { insertUnlessPresent } from "@ValenceDatabase/insertUnlessPresent";
import { recentSearch } from "@ValenceServer/db/Schema";
import { RECENT_SEARCHES_KEPT } from "@ValenceContracts/constants/RECENT_SEARCHES_KEPT";
import { recentSearchKey } from "@ValenceCore/functions/recentSearchKey";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { RecentSearchStore } from "@ValenceServer/recentSearches/RecentSearchStore";

const KEY_LONGEST = 255;

/**
 * What each profile searched for lately, held in the database, newest first and no more than the
 * number kept.
 *
 * A search remembered late, by a device that was offline, never moves one searched since back down.
 *
 * @param db - The database to read and write.
 * @returns The store.
 */
const createDatabaseRecentSearchStore = (db: AnyValenceDatabase): RecentSearchStore => {
  const newestFirst = (profileId: string) =>
    db
      .select()
      .from(recentSearch)
      .where(eq(recentSearch.profileId, profileId))
      .orderBy(desc(recentSearch.searchedAt));

  const keyOf = (words: string): string => recentSearchKey(words).slice(0, KEY_LONGEST);

  return {
    list: async (profileId) => {
      const rows = await newestFirst(profileId).limit(RECENT_SEARCHES_KEPT);

      return rows.map((row) => ({ words: row.words, searchedAt: row.searchedAt.toISOString() }));
    },

    remember: async (profileId, words, searchedAt) => {
      const wordsKey = keyOf(words);

      await insertUnlessPresent(db, recentSearch, {
        values: [{ id: randomUUID(), profileId, words, wordsKey, searchedAt }],
        target: [recentSearch.profileId, recentSearch.wordsKey],
      });
      await db
        .update(recentSearch)
        .set({ words, searchedAt })
        .where(
          and(
            eq(recentSearch.profileId, profileId),
            eq(recentSearch.wordsKey, wordsKey),
            lte(recentSearch.searchedAt, searchedAt),
          ),
        );

      const past = (await newestFirst(profileId)).slice(RECENT_SEARCHES_KEPT);

      if (past.length > 0) {
        await db.delete(recentSearch).where(
          inArray(
            recentSearch.id,
            past.map((row) => row.id),
          ),
        );
      }
    },

    forget: async (profileId, words) => {
      await db
        .delete(recentSearch)
        .where(and(eq(recentSearch.profileId, profileId), eq(recentSearch.wordsKey, keyOf(words))));
    },

    clear: async (profileId) => {
      await db.delete(recentSearch).where(eq(recentSearch.profileId, profileId));
    },
  };
};

export { createDatabaseRecentSearchStore };
