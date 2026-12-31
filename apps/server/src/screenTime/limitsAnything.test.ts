import { describe, expect, it } from "vitest";
import { limitsAnything } from "@ValenceServer/screenTime/limitsAnything";

const NOTHING = {
  weekdayMinutes: null,
  weekendMinutes: null,
  bedtime: null,
  counts: "everything",
  whenTimeIsUp: "finish",
} as const;

describe("limitsAnything", () => {
  it("says rules with no allowance and no bedtime limit nothing", () => {
    expect(limitsAnything(NOTHING)).toBe(false);
  });

  it("says an allowance on either kind of day, or a bedtime, limits", () => {
    expect(limitsAnything({ ...NOTHING, weekdayMinutes: 60 })).toBe(true);
    expect(limitsAnything({ ...NOTHING, weekendMinutes: 60 })).toBe(true);
    expect(limitsAnything({ ...NOTHING, bedtime: { from: 1140, until: 420 } })).toBe(true);
  });
});
