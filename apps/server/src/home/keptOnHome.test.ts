import { describe, expect, it } from "vitest";
import { and, asc, eq } from "drizzle-orm";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import { library, mediaItem } from "@ValenceServer/db/Schema";
import { aMediaItemRow } from "@ValenceServer/testing/aMediaItemRow";
import { narrowedForTest } from "@ValenceServer/visibility/narrowedForTest";
import type { HomePreferences } from "@ValenceContracts/schemas/HomePreferences";
import { keptOnHome } from "@ValenceServer/home/keptOnHome";

const STARTING_POSTGRES_MS = 60_000;

/**
 * A database of films with and without genres, and an anime library, reading back which titles a
 * profile's choices keep on its home page.
 *
 * @returns How to read the titles kept for a profile's choices.
 */
const aShelfOfTitles = async () => {
  const db = await aMigratedDatabase();

  await db.insert(library).values([
    { id: "films", name: "Films", kind: "movies", path: "/films" },
    { id: "anime", name: "Anime", kind: "anime", path: "/anime" },
  ]);
  await db.insert(mediaItem).values([
    { ...aMediaItemRow("drama", "films"), genres: ["Drama"] },
    { ...aMediaItemRow("cartoon", "films"), genres: ["Family", "Animation"] },
    { ...aMediaItemRow("unsorted", "films"), genres: null },
    { ...aMediaItemRow("no-genres", "films"), genres: [] },
    { ...aMediaItemRow("series", "anime"), genres: ["Action"] },
  ]);

  return async (homeLeavesOut: HomePreferences) =>
    (
      await db
        .select({ id: mediaItem.id })
        .from(mediaItem)
        .where(and(eq(mediaItem.container, "mkv"), keptOnHome(homeLeavesOut)))
        .orderBy(asc(mediaItem.id))
    ).map((row) => row.id);
};

describe("keptOnHome", () => {
  it("narrows nothing for a profile that keeps nothing off its home page", () => {
    expect(keptOnHome(undefined)).toBeUndefined();
    expect(
      keptOnHome({ leftOutLibraryIds: [], leftOutGenres: [], leftOutSections: [] }),
    ).toBeUndefined();
  });

  it("leaves out a title with any genre left off, by asking after each one", () => {
    const sql = narrowedForTest(() =>
      keptOnHome({
        leftOutLibraryIds: [],
        leftOutGenres: ["Animation", "Anime"],
        leftOutSections: [],
      }),
    );

    expect(sql.match(/"media_item"\."genres" @>/gu)).toHaveLength(2);
  });

  it(
    "leaves out the titles of a library left off",
    async () => {
      const keptFor = await aShelfOfTitles();

      expect(
        await keptFor({ leftOutLibraryIds: ["anime"], leftOutGenres: [], leftOutSections: [] }),
      ).toEqual(["cartoon", "drama", "no-genres", "unsorted"]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "leaves out a title with a genre left off, and keeps one with no genres at all",
    async () => {
      const keptFor = await aShelfOfTitles();

      expect(
        await keptFor({ leftOutLibraryIds: [], leftOutGenres: ["Animation"], leftOutSections: [] }),
      ).toEqual(["drama", "no-genres", "series", "unsorted"]);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "leaves out both at once",
    async () => {
      const keptFor = await aShelfOfTitles();

      expect(
        await keptFor({
          leftOutLibraryIds: ["anime"],
          leftOutGenres: ["Animation", "Drama"],
          leftOutSections: [],
        }),
      ).toEqual(["no-genres", "unsorted"]);
    },
    STARTING_POSTGRES_MS,
  );
});
