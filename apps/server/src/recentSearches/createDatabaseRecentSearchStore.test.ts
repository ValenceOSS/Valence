import { describe, expect, it } from "vitest";
import { aHousehold } from "@ValenceServer/testing/aHousehold";
import { createDatabaseRecentSearchStore } from "@ValenceServer/recentSearches/createDatabaseRecentSearchStore";

const STARTING_POSTGRES_MS = 60_000;

const at = (minute: number): Date => new Date(Date.UTC(2026, 0, 1, 0, minute));

describe("createDatabaseRecentSearchStore", { timeout: STARTING_POSTGRES_MS }, () => {
  it("moves the same words to the top rather than keeping them twice", async () => {
    const { db } = await aHousehold();
    const searches = createDatabaseRecentSearchStore(db);

    await searches.remember("pat", "dune", at(1));
    await searches.remember("pat", "heat", at(2));
    await searches.remember("pat", "Dune", at(3));
    await searches.remember("pat", "heat", at(0));

    expect((await searches.list("pat")).map((one) => one.words)).toEqual(["Dune", "heat"]);
  });

  it("drops the oldest past twenty, and forgets one or all of them", async () => {
    const { db } = await aHousehold();
    const searches = createDatabaseRecentSearchStore(db);

    for (let minute = 1; minute <= 21; minute += 1) {
      await searches.remember("pat", `search ${minute}`, at(minute));
    }

    const kept = await searches.list("pat");

    expect(kept).toHaveLength(20);
    expect(kept.at(-1)?.words).toBe("search 2");

    await searches.forget("pat", "Search 21");

    expect((await searches.list("pat"))[0]?.words).toBe("search 20");

    await searches.clear("pat");

    await expect(searches.list("pat")).resolves.toEqual([]);
  });
});
