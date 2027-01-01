import { beforeAll, describe, expect, it } from "vitest";
import { PLAYGROUND } from "@ValenceDatabase/PLAYGROUND";
import { aPlayground } from "@ValenceDatabase/aPlayground";
import { nullsLast } from "@ValenceDatabase/nullsLast";
import type { AnyDatabase } from "@ValenceDatabase/AnyDatabase";

let db: AnyDatabase;

beforeAll(async () => {
  db = await aPlayground();
  await db.insert(PLAYGROUND).values([
    { id: "a", name: "B", note: "b" },
    { id: "b", name: "Missing" },
    { id: "c", name: "A", note: "a" },
  ]);
}, 30_000);

describe("nullsLast", () => {
  it("puts the rows with nothing after the rest, largest first", async () => {
    const rows = await db
      .select({ name: PLAYGROUND.name })
      .from(PLAYGROUND)
      .orderBy(nullsLast(PLAYGROUND.note, "desc"));

    expect(rows.map((row) => row.name)).toEqual(["B", "A", "Missing"]);
  });

  it("and smallest first", async () => {
    const rows = await db
      .select({ name: PLAYGROUND.name })
      .from(PLAYGROUND)
      .orderBy(nullsLast(PLAYGROUND.note, "asc"));

    expect(rows.map((row) => row.name)).toEqual(["A", "B", "Missing"]);
  });
});
