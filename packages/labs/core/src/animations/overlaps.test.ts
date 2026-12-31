import { describe, expect, it } from "vitest";
import { overlaps } from "@ValenceLabs/core/animations/overlaps";

describe("overlaps", () => {
  it("knows a popup over its trigger", () => {
    expect(overlaps(new DOMRect(0, 0, 200, 200), new DOMRect(10, 10, 40, 20))).toBe(true);
  });

  it("knows a popup beside its trigger", () => {
    expect(overlaps(new DOMRect(0, 40, 200, 200), new DOMRect(0, 0, 40, 40))).toBe(false);
  });
});
