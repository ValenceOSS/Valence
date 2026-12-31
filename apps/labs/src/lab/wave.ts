/** A made-up run of readings that rises and falls like a real one, the same each time for the same seed. */
const wave = (n: number, base: number, swing: number, seed: number) =>
  Array.from({ length: n }, (_, at) =>
    Math.max(
      0,
      base + Math.sin(at / 3.1 + seed) * swing + Math.sin(at / 1.4 + seed * 3) * swing * 0.3,
    ),
  );

export { wave };
