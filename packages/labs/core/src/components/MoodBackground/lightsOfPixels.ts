import type { MoodLight } from './MoodBackground.types';

const READ_AT = 48;
const SPREAD = 1.9;
const ACROSS = 6;
const DOWN = 4;
const VIVID_FROM = 0.12;
const VIVID_FULL = 0.5;
const BRIGHT_FULL = 40;
const LIFT_TO = 170;
const BLUE_FROM = 185;
const BLUE_TO = 265;

const COLUMNS = Array.from(
  { length: ACROSS },
  (_, at) => Math.round(((at + 0.5) / ACROSS) * 1000) / 10,
);
const ROWS = Array.from({ length: DOWN }, (_, at) => Math.round(((at + 0.5) / DOWN) * 1000) / 10);
const ZONES = ROWS.flatMap((y, row) =>
  COLUMNS.map((x, column) => ({
    from: [column / ACROSS, row / DOWN, 1 / ACROSS, 1 / DOWN] as const,
    at: `${x}% ${y}%`,
  })),
);

const isBlue = (red: number, green: number, blue: number): boolean => {
  const peak = Math.max(red, green, blue);
  const span = peak - Math.min(red, green, blue);
  if (span === 0 || peak !== blue) return false;
  const hue = 60 * ((red - green) / span + 4);
  return hue >= BLUE_FROM && hue <= BLUE_TO;
};

const vividnessOf = (red: number, green: number, blue: number): number => {
  const peak = Math.max(red, green, blue);
  const floor = Math.min(red, green, blue);
  const saturation = peak === 0 ? 0 : (peak - floor) / peak;
  const vivid = Math.min(Math.max((saturation - VIVID_FROM) / (VIVID_FULL - VIVID_FROM), 0), 1);
  return Math.round(vivid * Math.min(peak / BRIGHT_FULL, 1) * 100) / 100;
};

/** Reads a picture, drawn small, as twenty-four coloured lights, one for each zone of a six by four grid, weighted by how vivid each zone is, as the app reads artwork for its backgrounds. */
const lightsOfPixels = (pixels: ArrayLike<number>, side: number): MoodLight[] =>
  ZONES.map((zone) => {
    const [left, top, width, height] = zone.from;
    const fromX = Math.floor(left * side);
    const fromY = Math.floor(top * side);
    const across = Math.max(1, Math.floor(width * side));
    const down = Math.max(1, Math.floor(height * side));
    let red = 0;
    let green = 0;
    let blue = 0;
    let counted = 0;
    for (let y = fromY; y < fromY + down; y += 1) {
      for (let x = fromX; x < fromX + across; x += 1) {
        const at = (y * side + x) * 4;
        const inside = x < side && y < side;
        red += inside ? (pixels[at] ?? 0) : 0;
        green += inside ? (pixels[at + 1] ?? 0) : 0;
        blue += inside ? (pixels[at + 2] ?? 0) : 0;
        counted += 1;
      }
    }
    const average = (red + green + blue) / (counted * 3);
    const lift = (channel: number) =>
      Math.max(0, Math.min(255, Math.round(average + (channel / counted - average) * SPREAD)));
    const read = [lift(red), lift(green), lift(blue)] as const;
    const weight = isBlue(...read) ? 0 : vividnessOf(...read);
    const peak = Math.max(...read);
    const raise = weight > 0 && peak > 0 && peak < LIFT_TO ? LIFT_TO / peak : 1;
    const [r, g, b] = read.map((channel) => Math.min(255, Math.round(channel * raise)));
    return { at: zone.at, color: `rgb(${r} ${g} ${b})`, weight };
  });

export { lightsOfPixels, READ_AT };
