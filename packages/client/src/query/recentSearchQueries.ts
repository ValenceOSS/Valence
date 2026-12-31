import { queryOptions } from "@tanstack/react-query";
import { RecentSearchListSchema } from "@ValenceContracts/schemas/RecentSearch";
import { readFromServer } from "@ValenceClient/query/readFromServer";
import { applyRecentSearchChange } from "@ValenceClient/recentSearches/applyRecentSearchChange";
import { keepRecentSearches } from "@ValenceClient/recentSearches/keepRecentSearches";
import { keptRecentSearches } from "@ValenceClient/recentSearches/keptRecentSearches";
import { sendRecentSearches } from "@ValenceClient/recentSearches/sendRecentSearches";

const RECENT_SEARCHES = ["recentSearches"] as const;

/**
 * What this profile searched for lately. It starts from what this device holds, so it is shown at
 * once and without the server, and reading it again first sends what the server has yet to hear.
 *
 * @param profileId - Whose list.
 * @returns The query.
 */
const list = (profileId: string | null) =>
  queryOptions({
    queryKey: [...RECENT_SEARCHES, profileId],
    queryFn: async ({ signal }) => {
      if (profileId === null) {
        return [];
      }

      await sendRecentSearches(profileId);

      const { searches } = await readFromServer("/api/recent-searches", RecentSearchListSchema);
      const { waiting } = keptRecentSearches(profileId);
      const merged = waiting.reduce(applyRecentSearchChange, searches);

      if (!signal.aborted) {
        keepRecentSearches(profileId, { searches: merged, waiting });
      }

      return merged;
    },
    enabled: profileId !== null,
    initialData: () => (profileId === null ? [] : keptRecentSearches(profileId).searches),
    initialDataUpdatedAt: 0,
    networkMode: "always",
    retry: false,
  });

const recentSearchQueries = { list, key: RECENT_SEARCHES };

export { recentSearchQueries };
