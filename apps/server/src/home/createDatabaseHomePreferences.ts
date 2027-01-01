import { eq } from "drizzle-orm";
import { upsert } from "@ValenceDatabase/upsert";
import { homePreference } from "@ValenceServer/db/Schema";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { HomePreferenceStore } from "@ValenceServer/home/HomePreferenceStore";

/**
 * What each profile keeps off its home page, kept in the database.
 *
 * @param db - The database.
 * @returns The store.
 */
const createDatabaseHomePreferences = (db: AnyValenceDatabase): HomePreferenceStore => {
  const read: HomePreferenceStore["read"] = async (profileId) => {
    const [row] = await db
      .select()
      .from(homePreference)
      .where(eq(homePreference.profileId, profileId))
      .limit(1);

    return {
      leftOutLibraryIds: row?.leftOutLibraryIds ?? [],
      leftOutGenres: row?.leftOutGenres ?? [],
      leftOutSections: row?.leftOutSections ?? [],
    };
  };

  return {
    read,

    change: async (profileId, change) => {
      const set = {
        ...(change.leftOutLibraryIds === undefined
          ? {}
          : { leftOutLibraryIds: [...new Set(change.leftOutLibraryIds)] }),
        ...(change.leftOutGenres === undefined
          ? {}
          : { leftOutGenres: [...new Set(change.leftOutGenres)] }),
        ...(change.leftOutSections === undefined
          ? {}
          : { leftOutSections: [...new Set(change.leftOutSections)] }),
        updatedAt: new Date(),
      };

      await upsert(db, homePreference, {
        values: [{ profileId, ...set }],
        target: homePreference.profileId,
        set,
      });

      return read(profileId);
    },
  };
};

export { createDatabaseHomePreferences };
