const PLAIN_WEIGHT = 1;

/**
 * The average colour of a run of pixels with the most colourful counting for the most, so a red
 * coat outweighs the snow around it, while a picture with no colour in it averages as it is, and
 * each pixel counting only as far as it is opaque, so what is see-through adds nothing.
 *
 * @param pixels - The pixels' red, green, blue and how opaque, four numbers to a pixel, each from 0
 *   to 255.
 * @returns The average red, green and blue, each from 0 to 255, or nothing where no pixel shows.
 */
const colourfulAverageOf = (
  pixels: ArrayLike<number>,
): readonly [number, number, number] | null => {
  const count = Math.floor(pixels.length / 4);
  const sums = [0, 0, 0];
  let weights = 0;

  for (let at = 0; at < count * 4; at += 4) {
    const red = pixels[at] ?? 0;
    const green = pixels[at + 1] ?? 0;
    const blue = pixels[at + 2] ?? 0;
    const opacity = (pixels[at + 3] ?? 0) / 255;
    const chroma = Math.max(red, green, blue) - Math.min(red, green, blue);
    const weight = (PLAIN_WEIGHT + chroma * chroma) * opacity;

    sums[0] = (sums[0] ?? 0) + red * weight;
    sums[1] = (sums[1] ?? 0) + green * weight;
    sums[2] = (sums[2] ?? 0) + blue * weight;
    weights += weight;
  }

  if (weights === 0) {
    return null;
  }

  return [(sums[0] ?? 0) / weights, (sums[1] ?? 0) / weights, (sums[2] ?? 0) / weights];
};

export { colourfulAverageOf };
