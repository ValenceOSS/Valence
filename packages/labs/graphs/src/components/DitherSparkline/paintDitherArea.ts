import { BAYER } from "@ValenceLabs/graphs/components/DitherSparkline/BAYER";

const DENSEST = 0.6;

const FAINTEST = 0.08;

const LIT = 150;

const UNLIT = 16;

/**
 * Fills the space under a line with squares of one colour, set close together just under the line
 * and thinning out towards the bottom through a 4×4 ordered dither, with the squares left out still
 * faintly there so the whole area reads as one texture. Above the line is left clear.
 *
 * @param image - The pixels to paint, one per square.
 * @param edgeOf - Where the line stands at a point across, as a share of the height from the top.
 * @param colour - The red, green and blue of the squares.
 */
const paintDitherArea = (
  image: ImageData,
  edgeOf: (across: number) => number,
  colour: readonly [number, number, number],
): void => {
  const { width, height, data } = image;

  for (let x = 0; x < width; x += 1) {
    const edge = edgeOf(width <= 1 ? 0 : x / (width - 1)) * height;

    for (let y = 0; y < height; y += 1) {
      const at = (y * width + x) * 4;
      const centre = y + 0.5;

      data[at] = colour[0];
      data[at + 1] = colour[1];
      data[at + 2] = colour[2];

      if (centre < edge) {
        data[at + 3] = 0;
        continue;
      }

      const depth = (centre - edge) / Math.max(1, height - edge);
      const density = FAINTEST + (DENSEST - FAINTEST) * (1 - depth);
      const threshold = ((BAYER[(y % 4) * 4 + (x % 4)] ?? 0) + 0.5) / 16;

      data[at + 3] = density > threshold ? LIT : UNLIT;
    }
  }
};

export { paintDitherArea };
