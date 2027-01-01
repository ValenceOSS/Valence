import { and, notInArray } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { mediaItem } from "@ValenceServer/db/Schema";
import { hasAnyGenre } from "@ValenceServer/smart/hasAnyGenre";
import type { HomePreferences } from "@ValenceContracts/schemas/HomePreferences";

/**
 * Keeps to the titles a profile wants on its home page: none from a library it left off, and none
 * with a genre it left off, while a title with no genres at all stays.
 *
 * @param homeLeavesOut - What the profile keeps off its home page, or nothing where it keeps nothing off.
 * @returns The condition, or nothing where nothing is left out.
 */
const keptOnHome = (homeLeavesOut: HomePreferences | undefined): SQL | undefined =>
  homeLeavesOut === undefined
    ? undefined
    : and(
        ...(homeLeavesOut.leftOutLibraryIds.length === 0
          ? []
          : [notInArray(mediaItem.libraryId, homeLeavesOut.leftOutLibraryIds)]),
        ...(homeLeavesOut.leftOutGenres.length === 0
          ? []
          : [hasAnyGenre(mediaItem.genres, homeLeavesOut.leftOutGenres, true)]),
      );

export { keptOnHome };
