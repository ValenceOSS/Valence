import { describe, expect, it } from "vitest";
import { stepIndex } from "@ValenceLabs/core/components/FileManager/stepIndex";

describe("stepIndex", () => {
  it("starts at the first item going down and the last going up", () => {
    expect(stepIndex("ArrowDown", -1, 5, 1)).toBe(0);
    expect(stepIndex("ArrowUp", -1, 5, 1)).toBe(4);
  });

  it("moves a whole row in a grid and one across it", () => {
    expect(stepIndex("ArrowDown", 1, 10, 4)).toBe(5);
    expect(stepIndex("ArrowRight", 1, 10, 4)).toBe(2);
    expect(stepIndex("ArrowLeft", 0, 10, 4)).toBe(0);
  });

  it("ignores left and right in a list, and keys that do not move", () => {
    expect(stepIndex("ArrowRight", 1, 5, 1)).toBeNull();
    expect(stepIndex("a", 1, 5, 1)).toBeNull();
    expect(stepIndex("ArrowDown", 0, 0, 1)).toBeNull();
  });

  it("jumps to either end and stops at the edges", () => {
    expect(stepIndex("Home", 3, 5, 1)).toBe(0);
    expect(stepIndex("End", 0, 5, 1)).toBe(4);
    expect(stepIndex("ArrowDown", 4, 5, 1)).toBe(4);
  });
});
