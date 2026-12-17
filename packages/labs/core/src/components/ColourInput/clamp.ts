/** Holds a number between a floor and a ceiling, 0 and 1 unless told otherwise. */
const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));

export { clamp };
