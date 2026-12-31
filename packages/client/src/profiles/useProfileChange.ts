import { useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { chooseLanguageHere } from "@ValenceClient/language/chooseLanguageHere";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { sessionQueries } from "@ValenceClient/query/sessionQueries";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import { changeWatchingProfile } from "@ValenceClient/profiles/changeWatchingProfile";
import type { ProfileChange } from "@ValenceClient/profiles/ProfileChange";

const SAVING = ["profiles", "watching", "saving"];

/**
 * A way to change the profile watching that shows at once and is kept in the order it was made.
 *
 * @returns The change, telling whether it was kept.
 */
const useProfileChange = () => {
  const cache = useQueryClient();
  const { mutateAsync: save } = useMutation({
    mutationKey: SAVING,
    mutationFn: ({ profile, change }: { profile: ViewerProfile; change: ProfileChange }) =>
      changeWatchingProfile(profile, change),
    scope: { id: SAVING.join(".") },
  });

  return useCallback(
    async (change: ProfileChange): Promise<boolean> => {
      const key = profileQueries.watching().queryKey;
      const before = cache.getQueryData<ViewerProfile | null>(key) ?? null;

      if (before === null) {
        return false;
      }

      const after: ViewerProfile = { ...before, ...change };

      void cache.cancelQueries({ queryKey: key });
      cache.setQueryData<ViewerProfile | null>(key, after);

      const isKept = await save({ profile: after, change });

      if (isKept && change.language !== undefined) {
        chooseLanguageHere(null);
      }

      if (cache.isMutating({ mutationKey: SAVING }) > 0) {
        return isKept;
      }

      void cache.invalidateQueries({ queryKey: profileQueries.key });
      void cache.invalidateQueries({ queryKey: sessionQueries.key });

      if (change.showsSeasonalRows !== undefined) {
        void cache.invalidateQueries({ queryKey: libraryQueries.seasonalFilmsKey });
      }

      return isKept;
    },
    [cache, save],
  );
};

export { useProfileChange };
