import { RECENT_SEARCHES_KEPT } from "@ValenceContracts/constants/RECENT_SEARCHES_KEPT";
import { recentSearchKey } from "@ValenceCore/functions/recentSearchKey";
import type { RecentSearch } from "@ValenceContracts/schemas/RecentSearch";
import type { RecentSearchStore } from "@ValenceServer/recentSearches/RecentSearchStore";

/**
 * Recent searches held in memory, so the routes can be exercised without a database.
 *
 * @returns The store.
 */
const createMemoryRecentSearchStore = (): RecentSearchStore => {
  const held = new Map<string, RecentSearch[]>();
  const without = (profileId: string, words: string) =>
    (held.get(profileId) ?? []).filter(
      (one) => recentSearchKey(one.words) !== recentSearchKey(words),
    );

  return {
    list: (profileId) => Promise.resolve(held.get(profileId) ?? []),

    remember: (profileId, words, searchedAt) => {
      held.set(
        profileId,
        [{ words, searchedAt: searchedAt.toISOString() }, ...without(profileId, words)]
          .sort((one, other) => other.searchedAt.localeCompare(one.searchedAt))
          .slice(0, RECENT_SEARCHES_KEPT),
      );

      return Promise.resolve();
    },

    forget: (profileId, words) => {
      held.set(profileId, without(profileId, words));

      return Promise.resolve();
    },

    clear: (profileId) => {
      held.delete(profileId);

      return Promise.resolve();
    },
  };
};

export { createMemoryRecentSearchStore };
