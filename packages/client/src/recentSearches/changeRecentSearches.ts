import { recentSearchKey } from "@ValenceCore/functions/recentSearchKey";
import type { RecentSearch } from "@ValenceContracts/schemas/RecentSearch";
import { applyRecentSearchChange } from "@ValenceClient/recentSearches/applyRecentSearchChange";
import { keepRecentSearches } from "@ValenceClient/recentSearches/keepRecentSearches";
import { keptRecentSearches } from "@ValenceClient/recentSearches/keptRecentSearches";
import type { RecentSearchChange } from "@ValenceClient/recentSearches/RecentSearchChangeSchema";

const MOST_WAITING = 100;

/**
 * Makes one change on this device at once, and queues it for the server. A change that makes an
 * earlier one pointless replaces it, so what waits stays short however long the server is away.
 *
 * @param profileId - Whose searches.
 * @param change - What was done.
 * @returns The list as it now reads.
 */
const changeRecentSearches = (profileId: string, change: RecentSearchChange): RecentSearch[] => {
  const kept = keptRecentSearches(profileId);
  const searches = applyRecentSearchChange(kept.searches, change);
  const stillMatters =
    change.kind === "clear"
      ? []
      : kept.waiting.filter(
          (one) =>
            one.kind === "clear" || recentSearchKey(one.words) !== recentSearchKey(change.words),
        );

  keepRecentSearches(profileId, {
    searches,
    waiting: [...stillMatters, change].slice(-MOST_WAITING),
  });

  return searches;
};

export { changeRecentSearches };
