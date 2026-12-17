const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));

export { clamp };
