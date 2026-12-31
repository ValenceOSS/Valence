import { describe, expect, it } from "vitest";
import { playbackQueries } from "@ValenceClient/query/playbackQueries";

describe("playbackQueries", () => {
  it("waits longer each time before asking for a track’s lines again, up to half a minute", () => {
    const { retryDelay } = playbackQueries.styledCues("a", "t");
    const waits = [0, 1, 2, 10].map((attempt) =>
      typeof retryDelay === "function" ? retryDelay(attempt, new Error("later")) : retryDelay,
    );

    expect(waits).toEqual([500, 1000, 2000, 30_000]);
  });
});
