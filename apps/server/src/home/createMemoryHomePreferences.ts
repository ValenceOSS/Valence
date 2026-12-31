import type { HomePreferences } from "@ValenceContracts/schemas/HomePreferences";
import type { HomePreferenceStore } from "@ValenceServer/home/HomePreferenceStore";

/**
 * What each profile keeps off its home page, held in memory, so the routes can be exercised without
 * a database.
 *
 * @param saved - What each profile already keeps off, by profile.
 * @returns The store.
 */
const createMemoryHomePreferences = (
  saved: Map<string, HomePreferences> = new Map(),
): HomePreferenceStore => {
  const read: HomePreferenceStore["read"] = (profileId) =>
    Promise.resolve(
      saved.get(profileId) ?? { leftOutLibraryIds: [], leftOutGenres: [], leftOutSections: [] },
    );

  return {
    read,

    change: async (profileId, change) => {
      const was = await read(profileId);

      saved.set(profileId, {
        leftOutLibraryIds:
          change.leftOutLibraryIds === undefined
            ? was.leftOutLibraryIds
            : [...new Set(change.leftOutLibraryIds)],
        leftOutGenres:
          change.leftOutGenres === undefined
            ? was.leftOutGenres
            : [...new Set(change.leftOutGenres)],
        leftOutSections:
          change.leftOutSections === undefined
            ? was.leftOutSections
            : [...new Set(change.leftOutSections)],
      });

      return read(profileId);
    },
  };
};

export { createMemoryHomePreferences };
