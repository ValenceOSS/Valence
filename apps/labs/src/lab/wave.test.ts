import { describe, expect, it } from "vitest";
import { wave } from "@ValenceLabsSite/lab/wave";

describe("wave", () => {
  it("makes the same readings for the same seed, never below nothing", () => {
    const readings = wave(24, 10, 20, 2);
    expect(readings).toHaveLength(24);
    expect(readings).toEqual(wave(24, 10, 20, 2));
    expect(Math.min(...readings)).toBeGreaterThanOrEqual(0);
  });
});
