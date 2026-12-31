import { describe, expect, it } from "vitest";
import { boxesMeet } from "@ValenceLabs/core/components/FileManager/boxesMeet";

const box = (left: number, top: number, right: number, bottom: number) => ({
  left,
  top,
  right,
  bottom,
});

describe("boxesMeet", () => {
  it("is true where boxes overlap and false where they only touch or are apart", () => {
    expect(boxesMeet(box(0, 0, 10, 10), box(5, 5, 20, 20))).toBe(true);
    expect(boxesMeet(box(0, 0, 10, 10), box(10, 0, 20, 10))).toBe(false);
    expect(boxesMeet(box(0, 0, 10, 10), box(0, 30, 10, 40))).toBe(false);
  });
});
