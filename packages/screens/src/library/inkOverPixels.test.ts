import { describe, expect, it } from "vitest";
import { inkOverPixels } from "@ValenceScreens/library/inkOverPixels";

const SIZE = 4;

const aPicture = (colourAt: (row: number, column: number) => number) =>
  Array.from({ length: SIZE * SIZE }, (_, at) => {
    const value = colourAt(Math.floor(at / SIZE), at % SIZE);

    return [value, value, value, 255];
  }).flat();

describe("inkOverPixels", () => {
  it("writes in dark letters over a bright part and light ones over a dark part", () => {
    const halves = aPicture((row) => (row < 2 ? 250 : 10));

    expect(inkOverPixels(halves, SIZE, { x: 0, y: 0, width: 1, height: 0.5 })).toBe("dark");
    expect(inkOverPixels(halves, SIZE, { x: 0, y: 0.5, width: 1, height: 0.5 })).toBe("light");
  });

  it("writes in light letters over a middling grey", () => {
    expect(
      inkOverPixels(
        aPicture(() => 128),
        SIZE,
        { x: 0, y: 0, width: 1, height: 1 },
      ),
    ).toBe("light");
  });

  it("reads at least one pixel of a part too small to hold one", () => {
    expect(
      inkOverPixels(
        aPicture(() => 255),
        SIZE,
        { x: 0, y: 0, width: 0.01, height: 0.01 },
      ),
    ).toBe("dark");
  });
});
