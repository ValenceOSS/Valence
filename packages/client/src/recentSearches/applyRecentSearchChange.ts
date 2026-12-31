import { RECENT_SEARCHES_KEPT } from "@ValenceContracts/constants/RECENT_SEARCHES_KEPT";
import { recentSearchKey } from "@ValenceCore/functions/recentSearchKey";
import type { RecentSearch } from "@ValenceContracts/schemas/RecentSearch";
import type { RecentSearchChange } from "@ValenceClient/recentSearches/RecentSearchChangeSchema";

/**
 * The list as it reads once one change is made to it.
 *
 * @param searches - The list, newest first.
 * @param change - What was done.
 * @returns The list, newest first and no longer than the number kept.
 */
const applyRecentSearchChange = (
  searches: readonly RecentSearch[],
  change: RecentSearchChange,
): RecentSearch[] => {
  if (change.kind === "clear") {
    return [];
  }

  const others = searches.filter(
    (one) => recentSearchKey(one.words) !== recentSearchKey(change.words),
  );

  return change.kind === "forget"
    ? others
    : [{ words: change.words, searchedAt: change.searchedAt }, ...others]
        .sort((one, other) => other.searchedAt.localeCompare(one.searchedAt))
        .slice(0, RECENT_SEARCHES_KEPT);
};

export { applyRecentSearchChange };
