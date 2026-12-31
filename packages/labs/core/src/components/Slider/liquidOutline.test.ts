import { describe, expect, it } from "vitest";
import { liquidOutline } from "@ValenceLabs/core/components/Slider/liquidOutline";

const heights = (path: string) =>
  [...path.matchAll(/L [\d.]+ ([\d.]+)/gu)].map((m) => Number(m[1]));

describe("liquidOutline", () => {
  it("draws a closed path the width of the segment", () => {
    const path = liquidOutline(40, 20, 4, 0, 20);
    expect(path.startsWith("path('M 0 ")).toBe(true);
    expect(path.endsWith("Z')")).toBe(true);
  });

  it("bulges around the pointer", () => {
    const flat = Math.min(...heights(liquidOutline(40, 20, 4, 0, 20)));
    const bulged = Math.min(...heights(liquidOutline(40, 20, 4, 3, 20)));
    expect(bulged).toBeLessThan(flat);
  });
});
