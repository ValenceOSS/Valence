import { describe, expect, it } from "vitest";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import { library, series } from "@ValenceServer/db/Schema";
import { copyHoldsWords } from "@ValenceServer/library/copyHoldsWords";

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

describe("copyHoldsWords", { timeout: STARTING_THE_DATABASE_MS }, () => {
  it.each([
    ["off", "whole", true],
    ["wall", "whole", true],
    ["zoe wall", "whole", true],
    ["wal", "whole", false],
    ["wal", "started", true],
    ["all", "started", false],
    ["100%", "started", false],
    ["人", "whole", true],
  ] as const)("looks for %s, %s, as words of their own", async (typed, ending, isThere) => {
    const db = await holding("Off Zoë-Wall 巨人");
    const found = await db
      .select({ id: series.id })
      .from(series)
      .where(copyHoldsWords(series.searchTitle, typed, ending));

    expect(found).toHaveLength(isThere ? 1 : 0);
  });
});
