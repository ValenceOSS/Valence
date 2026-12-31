import { describe, expect, it } from "vitest";
import { daysEndingOn } from "@ValenceServer/screenTime/daysEndingOn";

describe("daysEndingOn", () => {
  it("lists a week up to a day, oldest first, across the turn of a month and a year", () => {
    expect(daysEndingOn("2027-01-02", 7)).toEqual([
      "2026-12-27",
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
    ]);
  });

  it("crosses the day the clocks change without skipping or repeating one", () => {
    expect(daysEndingOn("2026-03-30", 3)).toEqual(["2026-03-28", "2026-03-29", "2026-03-30"]);
  });
});
