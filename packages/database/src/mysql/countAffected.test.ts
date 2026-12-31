import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { PLAYGROUND } from "@ValenceDatabase/mysql/PLAYGROUND";
import { aPlayground } from "@ValenceDatabase/mysql/aPlayground";
import { countAffected } from "@ValenceDatabase/mysql/countAffected";
import type { AnyDatabase } from "@ValenceDatabase/mysql/AnyDatabase";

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

  it("counts a row the write matched and left as it was", async () => {
    expect(countAffected(await db.update(PLAYGROUND).set({ note: "seen" }))).toBe(2);
  });

  it("reads the header mysql2 hands back", () => {
    expect(countAffected([{ affectedRows: 3 }, undefined])).toBe(3);
    expect(() => countAffected({ rowCount: 3 })).toThrow();
  });
});
