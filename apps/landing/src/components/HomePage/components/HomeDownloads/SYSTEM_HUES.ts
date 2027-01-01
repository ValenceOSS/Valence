import { DITHER_STOPS } from "@ValenceLabs/core/components/DitherGradient/DITHER_STOPS";

const SYSTEM_HUES = {
  mac: DITHER_STOPS,
  windows: [
    [6, 20, 52],
    [14, 74, 162],
    [22, 136, 214],
    [86, 196, 238],
    [196, 234, 250],
  ],
  linux: [
    [36, 14, 8],
    [132, 46, 18],
    [222, 104, 38],
    [248, 174, 78],
    [255, 228, 168],
  ],
} as const satisfies Record<string, readonly (readonly [number, number, number])[]>;

export { SYSTEM_HUES };
