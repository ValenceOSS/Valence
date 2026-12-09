type InkRegion = { x: number; y: number; width: number; height: number };

type Ink = 'light' | 'dark';

const BRIGHT = 0.6;

/**
 * Whether light or dark letters read best over part of a picture, from how bright that part is on
 * average, weighed as the eye weighs red, green and blue.
 *
 * @param pixels - The picture's pixels, four values each, read from a square canvas.
 * @param size - How many pixels wide and high the canvas is.
 * @param region - The part to read, as fractions of the picture from its top left corner.
 * @returns Dark letters over a bright part, light ones over anything else.
 */
const inkOverPixels = (pixels: ArrayLike<number>, size: number, region: InkRegion): Ink => {
  const left = Math.floor(region.x * size);
  const top = Math.floor(region.y * size);
  const right = Math.max(left + 1, Math.ceil((region.x + region.width) * size));
  const bottom = Math.max(top + 1, Math.ceil((region.y + region.height) * size));
  let sum = 0;
  let count = 0;

  for (let row = top; row < Math.min(bottom, size); row += 1) {
    for (let column = left; column < Math.min(right, size); column += 1) {
      const at = (row * size + column) * 4;

      sum +=
        (0.2126 * (pixels[at] ?? 0) +
          0.7152 * (pixels[at + 1] ?? 0) +
          0.0722 * (pixels[at + 2] ?? 0)) /
        255;
      count += 1;
    }
  }

  return count > 0 && sum / count > BRIGHT ? 'dark' : 'light';
};

export type { Ink, InkRegion };

export { inkOverPixels };
