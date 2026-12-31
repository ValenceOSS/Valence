import { describe, expect, it } from "vitest";
import { screenTimeRefusalFor } from "@ValenceServer/screenTime/screenTimeRefusalFor";

describe("screenTimeRefusalFor", () => {
  it("lets anything play where the server keeps no screen time or nobody is asking", async () => {
    await expect(screenTimeRefusalFor(undefined, "kid", null, "music", "song")).resolves.toBeNull();
    await expect(
      screenTimeRefusalFor({ mayStart: () => Promise.resolve("up") }, null, null, "music", "song"),
    ).resolves.toBeNull();
  });

  it("says why where time is up or it is bedtime", async () => {
    await expect(
      screenTimeRefusalFor({ mayStart: () => Promise.resolve("up") }, "kid", null, "music", "x"),
    ).resolves.toMatchObject({ code: "error.playback.screenTimeIsUpForToday" });
    await expect(
      screenTimeRefusalFor(
        { mayStart: () => Promise.resolve("bedtime") },
        "kid",
        "tv",
        "video",
        "x",
      ),
    ).resolves.toMatchObject({ code: "error.playback.itIsBedtime" });
  });

  it("lets it play where the clock does", async () => {
    await expect(
      screenTimeRefusalFor({ mayStart: () => Promise.resolve(null) }, "kid", "tv", "video", "x"),
    ).resolves.toBeNull();
  });
});
