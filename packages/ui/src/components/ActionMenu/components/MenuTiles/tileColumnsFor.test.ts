import { describe, expect, it } from "vitest";
import { tileColumnsFor } from "@ValenceUI/tileColumnsFor";

describe("tileColumnsFor", () => {
  it("shows up to four side by side", () => {
    expect([1, 2, 3, 4].map(tileColumnsFor)).toEqual([1, 2, 3, 4]);
  });

  it("shows four at once where there are more, leaving the rest to a scroll", () => {
    expect([5, 6, 9].map(tileColumnsFor)).toEqual([4, 4, 4]);
  });

  it("gives no tiles one in view rather than none", () => {
    expect(tileColumnsFor(0)).toBe(1);
  });
});
