import { describe, expect, it } from "vitest";
import { daysBetween } from "@ValenceLabs/core/components/ReleaseTimeline/daysBetween";

describe("daysBetween", () => {
  it("lists every day between two, both included", () => {
    expect(daysBetween("2026-12-30", "2027-01-02")).toEqual([
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
    ]);
  });

  it("gives one day where both are the same", () => {
    expect(daysBetween("2026-12-22", "2026-12-22")).toEqual(["2026-12-22"]);
  });

  it("gives none where the last comes first, or a day cannot be read", () => {
    expect(daysBetween("2026-12-22", "2026-12-21")).toEqual([]);
    expect(daysBetween("someday", "2026-12-21")).toEqual([]);
  });
});
