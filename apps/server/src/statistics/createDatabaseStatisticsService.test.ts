import { describe, expect, it } from "vitest";
import { aHousehold } from "@ValenceServer/testing/aHousehold";
import { createDatabaseStatisticsService } from "@ValenceServer/statistics/createDatabaseStatisticsService";

const STARTING_POSTGRES_MS = 60_000;

const A_PLAY = {
  profileId: "pat",
  mediaItemId: "film",
  mode: "DirectPlay",
  reasons: [],
  client: "TV",
} as const;

describe("createDatabaseStatisticsService", { timeout: STARTING_POSTGRES_MS }, () => {
  it("counts a play started again soon after on one device once, the latest way", async () => {
    const { db } = await aHousehold();
    let at = new Date("2026-10-17T12:00:00Z");
    const statistics = createDatabaseStatisticsService(db, () => at);

    await statistics.recordPlay(A_PLAY);
    at = new Date("2026-10-17T12:30:00Z");
    await statistics.recordPlay({
      ...A_PLAY,
      mode: "Transcode",
      reasons: ["VideoBitrateAboveLimit"],
    });

    const soonAfter = await statistics.read("week", "UTC");

    expect(soonAfter.modes).toEqual({ DirectPlay: 0, Remux: 0, DirectStream: 0, Transcode: 1 });
    expect(soonAfter.reasons).toEqual([{ code: "VideoBitrateAboveLimit", plays: 1 }]);

    at = new Date("2026-10-17T20:00:00Z");
    await statistics.recordPlay(A_PLAY);

    expect((await statistics.read("week", "UTC")).modes).toMatchObject({
      DirectPlay: 1,
      Transcode: 1,
    });
  });

  it("counts the same film on another device, or by another profile, as another play", async () => {
    const { db } = await aHousehold();
    const statistics = createDatabaseStatisticsService(db);

    await statistics.recordPlay(A_PLAY);
    await statistics.recordPlay({ ...A_PLAY, client: "Phone" });
    await statistics.recordPlay({ ...A_PLAY, profileId: "sam" });
    await statistics.recordPlay({ ...A_PLAY, profileId: null, client: null });
    await statistics.recordPlay({ ...A_PLAY, profileId: null, client: null });

    expect((await statistics.read("week", "UTC")).modes.DirectPlay).toBe(4);
  });
});
