import { describe, expect, it } from "vitest";
import { curveThrough } from "@ValenceLabs/graphs/components/Chart/curveThrough";

describe("curveThrough", () => {
  it("draws nothing for no points", () => {
    expect(curveThrough([])).toBe("");
  });

  it("only moves to a single point", () => {
    expect(curveThrough([{ x: 1, y: 2 }])).toBe("M1,2");
  });

  it("curves from point to point", () => {
    expect(
      curveThrough([
        { x: 0, y: 0 },
        { x: 3, y: 3 },
      ]),
    ).toBe("M0,0C1,1 2,2 3,3");
  });
});
