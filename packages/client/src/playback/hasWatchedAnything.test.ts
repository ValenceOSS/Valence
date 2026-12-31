import { describe, expect, it } from "vitest";
import { STARTED_AFTER_SECONDS } from "@ValenceContracts/schemas/WatchProgress";
import type { WatchProgress } from "@ValenceContracts/schemas/WatchProgress";
import { hasWatchedAnything } from "@ValenceClient/playback/hasWatchedAnything";

const progressOf = (change: Partial<WatchProgress> = {}): WatchProgress => ({
  mediaId: "00000000-0000-4000-8000-000000000001",
  positionSeconds: 0,
  durationSeconds: 3600,
  isFinished: false,
  updatedAt: "2026-01-01T00:00:00.000Z",
  ...change,
});

const byTitle = (...entries: WatchProgress[]): ReadonlyMap<string, WatchProgress> =>
  new Map(entries.map((entry) => [entry.mediaId, entry]));

describe("hasWatchedAnything", () => {
  it("says not for somebody with no progress at all", () => {
    expect(hasWatchedAnything(new Map())).toBe(false);
  });

  it("does not count a few seconds of something opened and closed", () => {
    const barely = progressOf({ positionSeconds: STARTED_AFTER_SECONDS - 1 });

    expect(hasWatchedAnything(byTitle(barely))).toBe(false);
  });

  it("counts something watched far enough to be offered again", () => {
    const started = progressOf({ positionSeconds: STARTED_AFTER_SECONDS });

    expect(hasWatchedAnything(byTitle(started))).toBe(true);
  });

  it("counts something finished, wherever it was left", () => {
    expect(hasWatchedAnything(byTitle(progressOf({ isFinished: true })))).toBe(true);
  });

  it("counts one title watched among several barely opened", () => {
    expect(
      hasWatchedAnything(
        byTitle(
          progressOf({ mediaId: "00000000-0000-4000-8000-000000000001", positionSeconds: 5 }),
          progressOf({ mediaId: "00000000-0000-4000-8000-000000000002", positionSeconds: 900 }),
        ),
      ),
    ).toBe(true);
  });
});
