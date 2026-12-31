import { describe, expect, it } from "vitest";
import { monotoneArea } from "@ValenceLabs/graphs/components/Chart/monotoneArea";

describe("monotoneArea", () => {
  it("closes each run down to the baseline", () => {
    expect(
      monotoneArea(
        [
          { x: 0, y: 0 },
          { x: 3, y: 3 },
        ],
        10,
      ),
    ).toBe("M0,0C1,1 2,2 3,3L3,10L0,10Z");
  });

  it("draws nothing for no readings", () => {
    expect(monotoneArea([null], 10)).toBe("");
  });
});
