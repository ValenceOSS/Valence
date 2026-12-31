import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { homeQueries } from "@ValenceClient/query/homeQueries";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { pluginQueries } from "@ValenceClient/query/pluginQueries";
import { viewingQueries } from "@ValenceClient/query/viewingQueries";
import type {
  HomePreferences,
  HomePreferencesChange,
} from "@ValenceContracts/schemas/HomePreferences";
import { saveHomePreferences } from "@ValenceClient/home/saveHomePreferences";

const SAVING = ["home", "preferences", "saving"];

/**
 * What this profile keeps off its home page, and a way to change it that shows at once and is kept
 * in the order it was made.
 *
 * @param isWanted - Whether to ask, which is only where the server keeps it.
 * @returns What it keeps off, or nothing while that is being read or where it could not be, whether
 *   it could not be read, a way to read it again, and a way to change it, given the change or worked out from what is kept
 *   off at the moment it is made, telling whether the change was kept.
 */
const useHomePreferences = (isWanted: boolean) => {
  const cache = useQueryClient();
  const asked = useQuery(homeQueries.preferences(isWanted));
  const { mutateAsync: save } = useMutation({
    mutationKey: SAVING,
    mutationFn: saveHomePreferences,
    scope: { id: SAVING.join(".") },
  });

  const change = useCallback(
    async (
      asked: HomePreferencesChange | ((was: HomePreferences) => HomePreferencesChange),
    ): Promise<boolean> => {
      const key = homeQueries.preferences().queryKey;
      const before =
        cache.getQueryData<HomePreferences>(key) ??
        (await cache.fetchQuery(homeQueries.preferences()).catch(() => null));

      if (before === null) {
        return false;
      }

      const wanted = typeof asked === "function" ? asked(before) : asked;

      void cache.cancelQueries({ queryKey: key });

      cache.setQueryData<HomePreferences>(key, {
        leftOutLibraryIds: wanted.leftOutLibraryIds ?? before.leftOutLibraryIds,
        leftOutGenres: wanted.leftOutGenres ?? before.leftOutGenres,
        leftOutSections: wanted.leftOutSections ?? before.leftOutSections,
      });

      const kept = await save(wanted);

      if (cache.isMutating({ mutationKey: SAVING }) > 0) {
        return kept !== null;
      }

      if (kept === null) {
        void cache.invalidateQueries({ queryKey: key });
      } else {
        cache.setQueryData(key, kept);
      }

      for (const rows of [
        [...libraryQueries.key, "across"],
        [...libraryQueries.key, "home-shelves"],
        [...libraryQueries.key, "picked-for-you"],
        libraryQueries.comingUp().queryKey,
        libraryQueries.seasonalFilmsKey,
        viewingQueries.becauseYouWatched(false).queryKey,
        pluginQueries.homeRows().queryKey,
      ]) {
        void cache.invalidateQueries({ queryKey: rows });
      }

      return kept !== null;
    },
    [cache, save],
  );

  const readAgain = useCallback(() => {
    void asked.refetch();
  }, [asked]);

  return { preferences: asked.data ?? null, isUnreadable: asked.isError, readAgain, change };
};

export { useHomePreferences };
