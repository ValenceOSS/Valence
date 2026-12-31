import { describe, expect, it } from "vitest";
import { monotoneLine } from "@ValenceLabs/graphs/components/Chart/monotoneLine";

describe("monotoneLine", () => {
  it("starts a new stroke after a gap", () => {
    const path = monotoneLine([{ x: 0, y: 0 }, { x: 3, y: 3 }, null, { x: 6, y: 1 }]);
    expect(path).toBe("M0,0C1,1 2,2 3,3M6,1");
  });
});
