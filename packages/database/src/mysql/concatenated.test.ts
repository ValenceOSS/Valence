import { beforeAll, describe, expect, it } from "vitest";
import { PLAYGROUND } from "@ValenceDatabase/mysql/PLAYGROUND";
import { aPlayground } from "@ValenceDatabase/mysql/aPlayground";
import { concatenated } from "@ValenceDatabase/mysql/concatenated";
import type { AnyDatabase } from "@ValenceDatabase/mysql/AnyDatabase";

let db: AnyDatabase;

beforeAll(async () => {
  db = await aPlayground();
  await db.insert(PLAYGROUND).values([
    { id: "a", name: "Films", note: "Arrival.mkv" },
    { id: "b", name: "Shows" },
  ]);
}, 30_000);

describe("concatenated", () => {
  it("joins pieces of text, reading a missing one as empty", async () => {
    const rows = await db
      .select({ path: concatenated(PLAYGROUND.name, "/", PLAYGROUND.note) })
      .from(PLAYGROUND)
      .orderBy(PLAYGROUND.id);

    expect(rows).toEqual([{ path: "Films/Arrival.mkv" }, { path: "Shows/" }]);
  });
});
