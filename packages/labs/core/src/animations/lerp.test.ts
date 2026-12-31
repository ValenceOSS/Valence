import { describe, expect, it } from "vitest";
import { lerp } from "@ValenceLabs/core/animations/lerp";

describe("lerp", () => {
  it("finds the number a share of the way along", () => {
    expect(lerp(10, 20, 0)).toBe(10);
    expect(lerp(10, 20, 0.5)).toBe(15);
    expect(lerp(10, 20, 1)).toBe(20);
  });
});
