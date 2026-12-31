import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RECENT_SEARCH_LONGEST } from "@ValenceContracts/schemas/RecentSearch";
import type { RecentSearch } from "@ValenceContracts/schemas/RecentSearch";
import { useWatchingProfile } from "@ValenceClient/profiles/useWatchingProfile";
import { recentSearchQueries } from "@ValenceClient/query/recentSearchQueries";
import { changeRecentSearches } from "@ValenceClient/recentSearches/changeRecentSearches";
import { sendRecentSearches } from "@ValenceClient/recentSearches/sendRecentSearches";
import type { RecentSearchChange } from "@ValenceClient/recentSearches/RecentSearchChangeSchema";

type RecentSearches = {
  searches: RecentSearch[];
  remember: (words: string) => void;
  forget: (words: string) => void;
  clear: () => void;
};

/**
 * The recent searches of whoever is watching, and what changes them. A change shows at once and is
 * sent to the server as soon as it can be heard.
 *
 * @returns The searches, newest first, and how to change them.
 */
const useRecentSearches = (): RecentSearches => {
  const cache = useQueryClient();
  const profileId = useWatchingProfile();
  const held = useQuery(recentSearchQueries.list(profileId));

  const change = useCallback(
    (made: RecentSearchChange) => {
      if (profileId === null) {
        return;
      }

      const { queryKey } = recentSearchQueries.list(profileId);

      void cache.cancelQueries({ queryKey }, { revert: false });
      cache.setQueryData(queryKey, changeRecentSearches(profileId, made));
      void sendRecentSearches(profileId).then(() => cache.invalidateQueries({ queryKey }));
    },
    [cache, profileId],
  );

  const remember = useCallback(
    (words: string) => {
      const said = words.trim().slice(0, RECENT_SEARCH_LONGEST).trim();

      if (said !== "") {
        change({ kind: "remember", words: said, searchedAt: new Date().toISOString() });
      }
    },
    [change],
  );

  const forget = useCallback(
    (words: string) => {
      change({ kind: "forget", words });
    },
    [change],
  );

  const clear = useCallback(() => {
    change({ kind: "clear" });
  }, [change]);

  return { searches: held.data, remember, forget, clear };
};

export type { RecentSearches };

export { useRecentSearches };
