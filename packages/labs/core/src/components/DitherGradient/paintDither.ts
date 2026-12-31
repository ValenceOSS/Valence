import { BAYER } from '@ValenceLabs/core/components/DitherGradient/BAYER';
import { DITHER_STOPS } from '@ValenceLabs/core/components/DitherGradient/DITHER_STOPS';

const STRENGTH = 0.2;

/**
 * Paints a gradient running from the first stop at the top left to the last at the bottom right, its angle swaying and a slow wave rolling through it as time passes, each pixel taking one
 * of the two stops either side of where it falls, chosen by a 4×4 ordered dither and laid faintly
 * over the smooth blend, so the gradient shows a soft pattern of squares.
 *
 * @param image - The pixels to paint, one per square.
 * @param seconds - How far into its drift the gradient is.
 * @param stops - The colours it runs through, first to last.
 * @param isFromTop - Whether it spreads down and out from the top centre rather than corner to corner.
 */
const paintDither = (
  image: ImageData,
  seconds: number,
  stops: readonly (readonly [number, number, number])[] = DITHER_STOPS,
  isFromTop = false,
): void => {
  const { width, height, data } = image;
  const steps = stops.length - 1;
  const angle = Math.PI / 4 + 0.3 * Math.sin(seconds * 0.17);
  const across = Math.cos(angle);
  const down = Math.sin(angle);
  const span = across + down;

  for (let y = 0; y < height; y += 1) {
    const v = y / Math.max(1, height - 1);

    for (let x = 0; x < width; x += 1) {
      const u = x / Math.max(1, width - 1);
      const wave = 0.07 * Math.sin(seconds * 0.6 + u * 3.1 + v * 2.3);
      const reach = isFromTop
        ? Math.hypot((u - 0.5) * 0.9, v) / 1.03
        : (u * across + v * down) / span;
      const along = Math.min(1, Math.max(0, reach + wave));
      const scaled = along * steps;
      const lower = Math.min(steps - 1, Math.floor(scaled));
      const threshold = ((BAYER[(y % 4) * 4 + (x % 4)] ?? 0) + 0.5) / 16;
      const part = scaled - lower;
      const from = stops[lower] ?? [0, 0, 0];
      const to = stops[lower + 1] ?? from;
      const stop = part > threshold ? to : from;
      const at = (y * width + x) * 4;

      for (let channel = 0; channel < 3; channel += 1) {
        const smooth = (from[channel] ?? 0) + ((to[channel] ?? 0) - (from[channel] ?? 0)) * part;
        data[at + channel] = smooth + ((stop[channel] ?? 0) - smooth) * STRENGTH;
      }

      data[at + 3] = 255;
    }
  }
};

export { paintDither };
