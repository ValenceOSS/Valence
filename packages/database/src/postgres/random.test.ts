import { beforeAll, describe, expect, it } from "vitest";
import { PLAYGROUND } from "@ValenceDatabase/postgres/PLAYGROUND";
import { aPlayground } from "@ValenceDatabase/postgres/aPlayground";
import { random } from "@ValenceDatabase/postgres/random";
import type { AnyDatabase } from "@ValenceDatabase/postgres/AnyDatabase";

let db: AnyDatabase;

beforeAll(async () => {
  db = await aPlayground();
  await db.insert(PLAYGROUND).values({ id: "a", name: "Chance" });
}, 30_000);

describe("random", () => {
  it("gives a number from 0 up to 1", async () => {
    const [row] = await db.select({ roll: random() }).from(PLAYGROUND);

    expect(row?.roll).toBeGreaterThanOrEqual(0);
    expect(row?.roll).toBeLessThan(1);
  });
});
