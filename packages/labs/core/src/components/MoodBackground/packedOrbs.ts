import type { Orbs } from "@ValenceLabs/core/components/MoodBackground/MoodBackground.types";

/** Packs each orb into four numbers for the shader: where it sits, how strongly it glows, and its colour folded into one. */
const packedOrbs = (orbs: Orbs): Float32Array =>
  new Float32Array(
    orbs.flatMap(([x = 0, y = 0, strength = 0, red = 0, green = 0, blue = 0]) => [
      x,
      y,
      strength,
      Math.round(red * 255) * 65536 + Math.round(green * 255) * 256 + Math.round(blue * 255),
    ]),
  );

export { packedOrbs };
