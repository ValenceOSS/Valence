import { describe, expect, it } from "vitest";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import { library, series } from "@ValenceServer/db/Schema";
import { copyHoldsEveryWord } from "@ValenceServer/library/copyHoldsEveryWord";

const STARTING_THE_DATABASE_MS = 60_000;

/**
 * A database holding one show of some name.
 *
 * @param title - The name.
 * @returns The database.
 */
const holding = async (title: string) => {
  const db = await aMigratedDatabase();

  await db.insert(library).values({ id: "l", name: "Shows", kind: "shows", path: "/shows" });
  await db.insert(series).values({ id: "s", libraryId: "l", key: "k", title });

  return db;
};

describe("copyHoldsEveryWord", { timeout: STARTING_THE_DATABASE_MS }, () => {
  it.each([
    ["example road", true],
    ["town exam", true],
    ["exam town", false],
    ["road river", false],
    ["road", false],
  ])("looks for every word of %s in any order", async (typed, isThere) => {
    const db = await holding("The Long Road to Example Town");
    const found = await db
      .select({ id: series.id })
      .from(series)
      .where(copyHoldsEveryWord(series.searchTitle, typed));

    expect(found).toHaveLength(isThere ? 1 : 0);
  });
});
