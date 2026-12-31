import { describe, expect, it } from "vitest";
import { clamp } from "@ValenceLabs/core/components/ColourInput/clamp";

describe("clamp", () => {
  it("holds a number between 0 and 1 by default", () => {
    expect(clamp(-1)).toBe(0);
    expect(clamp(0.4)).toBe(0.4);
    expect(clamp(2)).toBe(1);
  });

  it("takes its own floor and ceiling", () => {
    expect(clamp(500, 0, 360)).toBe(360);
  });
});
