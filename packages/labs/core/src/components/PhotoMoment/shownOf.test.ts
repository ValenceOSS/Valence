import { describe, expect, it } from "vitest";
import { shownOf } from "@ValenceLabs/core/components/PhotoMoment/shownOf";

describe("shownOf", () => {
  it("fills three rows around the lead photo and counts the rest on the last tile", () => {
    expect(shownOf(30, 5, false)).toEqual({ lead: true, shown: 12, hidden: 19 });
  });

  it("shows everything once opened or when it all fits", () => {
    expect(shownOf(30, 5, true)).toEqual({ lead: true, shown: 30, hidden: 0 });
    expect(shownOf(8, 5, false)).toEqual({ lead: true, shown: 8, hidden: 0 });
  });

  it("keeps a small moment to plain tiles so it leaves no gaps", () => {
    expect(shownOf(4, 5, false)).toEqual({ lead: false, shown: 4, hidden: 0 });
  });
});
