import { describe, expect, it } from "vitest";
import { dayOfDate } from "@ValenceLabs/core/components/ReleaseTimeline/dayOfDate";

describe("dayOfDate", () => {
  it("writes the reader’s day, padded", () => {
    expect(dayOfDate(new Date(2027, 0, 4, 23, 30))).toBe("2027-01-04");
  });
});
