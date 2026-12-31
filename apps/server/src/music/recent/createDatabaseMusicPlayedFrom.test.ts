import { describe, expect, it } from "vitest";
import { aHousehold } from "@ValenceServer/testing/aHousehold";
import { createDatabaseMusicPlayedFrom } from "@ValenceServer/music/recent/createDatabaseMusicPlayedFrom";

const STARTING_POSTGRES_MS = 60_000;

describe("createDatabaseMusicPlayedFrom", { timeout: STARTING_POSTGRES_MS }, () => {
  it("keeps each place once, the latest played from first, liked songs among them", async () => {
    const { db } = await aHousehold();
    const playedFrom = createDatabaseMusicPlayedFrom(db);

    await playedFrom.record("pat", { kind: "album", id: "a1" }, 1_000);
    await playedFrom.record("pat", { kind: "liked", id: null }, 2_000);
    await playedFrom.record("pat", { kind: "mix", id: "daily-1" }, 3_000);
    await playedFrom.record("pat", { kind: "album", id: "a1" }, 4_000);

    expect(await playedFrom.list("pat", 10)).toEqual([
      { kind: "album", id: "a1" },
      { kind: "mix", id: "daily-1" },
      { kind: "liked", id: null },
    ]);
    expect(await playedFrom.list("pat", 1)).toEqual([{ kind: "album", id: "a1" }]);
  });

  it("keeps liked songs as one place whatever id a report gives them", async () => {
    const { db } = await aHousehold();
    const playedFrom = createDatabaseMusicPlayedFrom(db);

    await playedFrom.record("pat", { kind: "liked", id: null }, 1_000);
    await playedFrom.record("pat", { kind: "liked", id: "stray" }, 2_000);

    expect(await playedFrom.list("pat", 10)).toEqual([{ kind: "liked", id: null }]);
  });

  it("keeps only the latest two hundred places", async () => {
    const { db } = await aHousehold();
    const playedFrom = createDatabaseMusicPlayedFrom(db);

    for (let at = 1; at <= 205; at += 1) {
      await playedFrom.record("pat", { kind: "album", id: `a${at.toString()}` }, at * 1_000);
    }

    const kept = await playedFrom.list("pat", 500);

    expect(kept).toHaveLength(200);
    expect(kept[0]).toEqual({ kind: "album", id: "a205" });
    expect(kept.at(-1)).toEqual({ kind: "album", id: "a6" });
  });
});
