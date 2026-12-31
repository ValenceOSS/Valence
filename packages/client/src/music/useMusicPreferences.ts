import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { musicQueries } from "@ValenceClient/query/musicQueries";
import type {
  MusicPreferences,
  MusicPreferencesChange,
} from "@ValenceContracts/schemas/MusicPreferences";
import { saveMusicPreferences } from "@ValenceClient/music/saveMusicPreferences";

/**
 * What this profile chose for its music, and a way to change it. A change is shown at once and then
 * kept, and put back as it was where the server would not keep it.
 *
 * @returns What it chose, or nothing while that is being read or where it could not be, and a way
 *   to change some of it, telling whether the change was kept.
 */
const useMusicPreferences = () => {
  const cache = useQueryClient();
  const asked = useQuery(musicQueries.preferences());

  const change = useCallback(
    async (wanted: MusicPreferencesChange): Promise<boolean> => {
      const key = musicQueries.preferences().queryKey;
      const before = cache.getQueryData<MusicPreferences>(key);

      if (before !== undefined) {
        cache.setQueryData<MusicPreferences>(key, {
          ...before,
          ...(wanted.country === undefined
            ? {}
            : { country: wanted.country, homeCountry: wanted.country ?? before.homeCountry }),
          ...(wanted.order === undefined ? {} : { order: wanted.order }),
          ...(wanted.hidden === undefined ? {} : { hidden: wanted.hidden }),
          ...(wanted.hero === undefined ? {} : { hero: wanted.hero }),
          ...(wanted.heroLeavesOutRequests === undefined
            ? {}
            : { heroLeavesOutRequests: wanted.heroLeavesOutRequests }),
          ...(wanted.blockedArtists === undefined ? {} : { blockedArtists: wanted.blockedArtists }),
          ...(wanted.blockedGenres === undefined ? {} : { blockedGenres: wanted.blockedGenres }),
        });
      }

      const kept = await saveMusicPreferences(wanted);

      cache.setQueryData(key, kept ?? before);

      return kept !== null;
    },
    [cache],
  );

  return { preferences: asked.data ?? null, change };
};

export { useMusicPreferences };
