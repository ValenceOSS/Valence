import { describe, expect, it } from "vitest";
import { heightAlong } from "@ValenceLabs/graphs/components/DitherSparkline/heightAlong";

describe("heightAlong", () => {
  it("stands the highest reading near the top and nothing near the bottom", () => {
    expect(heightAlong([0, 100], 100, 1)).toBeLessThan(heightAlong([0, 100], 100, 0));
    expect(heightAlong([0, 100], 100, 0)).toBeCloseTo(0.96);
    expect(heightAlong([0, 100], 100, 1)).toBeCloseTo(0.14);
  });

  it("runs straight between two readings", () => {
    expect(heightAlong([0, 100], 100, 0.5)).toBeCloseTo((0.96 + 0.14) / 2);
  });

  it("holds readings past the top at the top", () => {
    expect(heightAlong([500], 100, 0)).toBeCloseTo(0.14);
  });

  it("lies on the floor with no readings", () => {
    expect(heightAlong([], 100, 0.5)).toBeCloseTo(0.96);
  });
});
