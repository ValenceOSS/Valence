import { describe, expect, it } from "vitest";
import { slopesOf } from "@ValenceLabs/graphs/components/Chart/slopesOf";

describe("slopesOf", () => {
  it("runs straight through two points", () => {
    expect(
      slopesOf([
        { x: 0, y: 0 },
        { x: 2, y: 4 },
      ]),
    ).toEqual([2, 2]);
  });

  it("lies flat at a peak so the curve does not overshoot it", () => {
    const slopes = slopesOf([
      { x: 0, y: 0 },
      { x: 1, y: 5 },
      { x: 2, y: 0 },
    ]);
    expect(slopes[1]).toBe(0);
  });

  it("follows a steady rise", () => {
    const slopes = slopesOf([
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      { x: 2, y: 2 },
    ]);
    expect(slopes).toEqual([1, 1, 1]);
  });

  it("gives nothing for one point", () => {
    expect(slopesOf([{ x: 0, y: 0 }])).toEqual([0]);
  });
});
