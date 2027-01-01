import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { PLAYGROUND } from "@ValenceDatabase/PLAYGROUND";
import { aPlayground } from "@ValenceDatabase/aPlayground";
import { countAffected } from "@ValenceDatabase/countAffected";
import type { AnyDatabase } from "@ValenceDatabase/AnyDatabase";

let db: AnyDatabase;

beforeAll(async () => {
  db = await aPlayground();
  await db.insert(PLAYGROUND).values([
    { id: "a", name: "Measured a" },
    { id: "b", name: "Measured b" },
  ]);
}, 30_000);

describe("countAffected", () => {
  it("counts the rows a write changed", async () => {
    expect(countAffected(await db.update(PLAYGROUND).set({ note: "seen" }))).toBe(2);
  });

  it("counts none where nothing matched", async () => {
    expect(countAffected(await db.delete(PLAYGROUND).where(eq(PLAYGROUND.name, "Nobody")))).toBe(0);
  });

  it("reads node-postgres, which names the count rowCount", () => {
    expect(countAffected({ rowCount: 3 })).toBe(3);
    expect(countAffected({ rowCount: null })).toBe(0);
  });
});
