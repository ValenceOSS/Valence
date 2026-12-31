import { describe, expect, it } from "vitest";
import { paintDitherArea } from "@ValenceLabs/graphs/components/DitherSparkline/paintDitherArea";

const imageOf = (width: number, height: number): ImageData => ({
  width,
  height,
  data: new Uint8ClampedArray(width * height * 4),
  colorSpace: "srgb",
});

const alphaAt = (image: ImageData, x: number, y: number): number =>
  image.data[(y * image.width + x) * 4 + 3] ?? -1;

describe("paintDitherArea", () => {
  it("leaves the space above the line clear", () => {
    const image = imageOf(8, 16);

    paintDitherArea(image, () => 0.5, [10, 20, 30]);

    expect(alphaAt(image, 0, 0)).toBe(0);
    expect(alphaAt(image, 3, 7)).toBe(0);
  });

  it("fills more squares just under the line than at the bottom", () => {
    const image = imageOf(16, 32);

    paintDitherArea(image, () => 0, [10, 20, 30]);

    const litIn = (from: number, to: number): number => {
      let lit = 0;

      for (let y = from; y < to; y += 1) {
        for (let x = 0; x < 16; x += 1) {
          lit += alphaAt(image, x, y) > 100 ? 1 : 0;
        }
      }

      return lit;
    };

    expect(litIn(0, 8)).toBeGreaterThan(litIn(24, 32));
    expect(litIn(24, 32)).toBeGreaterThan(0);
  });

  it("paints every square in the colour given", () => {
    const image = imageOf(2, 2);

    paintDitherArea(image, () => 0, [10, 20, 30]);

    expect(Array.from(image.data.slice(0, 3))).toEqual([10, 20, 30]);
  });
});
