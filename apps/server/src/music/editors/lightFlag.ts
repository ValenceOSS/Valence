const BANDS = [
  { at: 0.3, width: 0.11, strength: 0.9 },
  { at: 0.55, width: 0.07, strength: 0.6 },
  { at: 0.78, width: 0.14, strength: 0.75 },
] as const;

const TILES = 10;

const clamp = (value: number, lowest: number, highest: number): number =>
  Math.min(highest, Math.max(lowest, value));

/**
 * How bright the light falls on a point of a square: soft streaks crossing it on a slant, as the
 * Tide wallpaper's light does, their slant and place set by the seed.
 *
 * @param x - Across, from 0 to 1.
 * @param y - Down, from 0 to 1.
 * @param seed - What sets the streaks, so one picture always gets the same light.
 * @returns The light, from 0 to 1.
 */
const lightAt = (x: number, y: number, seed: number): number => {
  const slant = 0.45 + (seed % 7) * 0.06;
  const along = x * Math.cos(slant) + y * Math.sin(slant);
  const shift = ((seed % 11) - 5) * 0.025;
  const lit = BANDS.reduce(
    (sum, band) => sum + band.strength * Math.exp(-(((along - band.at - shift) / band.width) ** 2)),
    0.12,
  );

  return clamp(lit * 1.25, 0, 1);
};

/**
 * Draws a flag as Valence's chart covers are drawn: averaged into a grid of square tiles, each tile
 * darker or brighter as the light falls on it.
 *
 * @param flag - The flag, a square of red, green and blue bytes, row after row.
 * @param edge - How many pixels wide and high the square is.
 * @param seed - What sets the light.
 * @returns The tiled flag, in the same form.
 */
const lightFlag = (flag: Uint8Array, edge: number, seed: number): Uint8Array => {
  const lit = new Uint8Array(edge * edge * 3);
  const tile = edge / TILES;

  for (let across = 0; across < TILES; across += 1) {
    for (let down = 0; down < TILES; down += 1) {
      const left = Math.floor(across * tile);
      const right = Math.floor((across + 1) * tile);
      const top = Math.floor(down * tile);
      const bottom = Math.floor((down + 1) * tile);
      const sum = [0, 0, 0];
      let light = 0;
      let count = 0;

      for (let y = top; y < bottom; y += 1) {
        for (let x = left; x < right; x += 1) {
          const at = (y * edge + x) * 3;

          sum[0] = (sum[0] ?? 0) + (flag[at] ?? 0);
          sum[1] = (sum[1] ?? 0) + (flag[at + 1] ?? 0);
          sum[2] = (sum[2] ?? 0) + (flag[at + 2] ?? 0);
          light += lightAt(x / edge, y / edge, seed);
          count += 1;
        }
      }

      const keep = 0.45 + 0.7 * (light / Math.max(1, count));
      const shade = sum.map((channel) =>
        clamp(Math.round((channel / Math.max(1, count)) * keep), 0, 255),
      );

      for (let y = top; y < bottom; y += 1) {
        for (let x = left; x < right; x += 1) {
          lit.set(shade, (y * edge + x) * 3);
        }
      }
    }
  }

  return lit;
};

export { lightAt, lightFlag };
