import type { MoodLight } from "@ValenceLabs/core/components/MoodBackground/MoodBackground.types";

const HOUSE_LIGHTS: readonly MoodLight[] = [
  "rgb(56 68 150)",
  "rgb(48 60 138)",
  "rgb(44 54 124)",
  "rgb(50 62 142)",
  "rgb(40 50 118)",
].map((color) => ({ color }));

export { HOUSE_LIGHTS };
