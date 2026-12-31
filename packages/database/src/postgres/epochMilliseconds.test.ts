import { beforeAll, describe, expect, it } from "vitest";
import { PLAYGROUND } from "@ValenceDatabase/postgres/PLAYGROUND";
import { aPlayground } from "@ValenceDatabase/postgres/aPlayground";
import { epochMilliseconds } from "@ValenceDatabase/postgres/epochMilliseconds";
import type { AnyDatabase } from "@ValenceDatabase/postgres/AnyDatabase";

const MOMENT = new Date("2026-09-30T12:34:56.789Z");

let db: AnyDatabase;

beforeAll(async () => {
  db = await aPlayground();
  await db.insert(PLAYGROUND).values({ id: "a", name: "Moment", startedAt: MOMENT });
}, 30_000);

describe("epochMilliseconds", () => {
  it("reads a moment as JavaScript counts time", async () => {
    await expect(
      db.select({ at: epochMilliseconds(PLAYGROUND.startedAt) }).from(PLAYGROUND),
    ).resolves.toEqual([{ at: MOMENT.getTime() }]);
  });
});
