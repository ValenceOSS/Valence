import { beforeAll, describe, expect, it } from "vitest";
import { PLAYGROUND } from "@ValenceDatabase/PLAYGROUND";
import { aPlayground } from "@ValenceDatabase/aPlayground";
import { containsInsensitively } from "@ValenceDatabase/containsInsensitively";
import { likeLiterally } from "@ValenceDatabase/likeLiterally";
import type { AnyDatabase } from "@ValenceDatabase/AnyDatabase";

let db: AnyDatabase;

beforeAll(async () => {
  db = await aPlayground();
  await db.insert(PLAYGROUND).values([
    { id: "a", name: "The Dangers in My Heart" },
    { id: "b", name: "100% Orange Juice" },
    { id: "c", name: "Arrival" },
  ]);
}, 30_000);

describe("containsInsensitively", () => {
  it("matches whatever the case of either side", async () => {
    await expect(
      db
        .select({ name: PLAYGROUND.name })
        .from(PLAYGROUND)
        .where(containsInsensitively(PLAYGROUND.name, "%DANGERS%")),
    ).resolves.toEqual([{ name: "The Dangers in My Heart" }]);
  });

  it("matches a percent sign as written once the text is escaped", async () => {
    await expect(
      db
        .select({ name: PLAYGROUND.name })
        .from(PLAYGROUND)
        .where(containsInsensitively(PLAYGROUND.name, `%${likeLiterally("0%")}%`)),
    ).resolves.toEqual([{ name: "100% Orange Juice" }]);
  });
});
