import { GUIDE_SIZES } from "@ValenceLabs/core/components/ProgrammeGuide/GUIDE_SIZES";

const HOUR_MS = 60 * 60 * 1000;

/**
 * How far along a guide's hours a moment falls, in pixels from the start, kept within the hours
 * shown.
 *
 * @param at - The moment, in milliseconds.
 * @param from - The start of the hours shown, in milliseconds.
 * @param until - The end of the hours shown, in milliseconds.
 * @returns The distance from the start of the hours shown.
 */
const alongTheGuide = (at: number, from: number, until: number): number =>
  ((Math.min(Math.max(at, from), until) - from) / HOUR_MS) * GUIDE_SIZES.hour;

export { alongTheGuide };
