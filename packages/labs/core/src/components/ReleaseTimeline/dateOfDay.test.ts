import { describe, expect, it } from "vitest";
import { dateOfDay } from "@ValenceLabs/core/components/ReleaseTimeline/dateOfDay";

describe("dateOfDay", () => {
  it("starts the day where the reader is", () => {
    const date = dateOfDay("2027-01-04");
    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()]).toEqual([
      2027, 0, 4, 0,
    ]);
  });
});
