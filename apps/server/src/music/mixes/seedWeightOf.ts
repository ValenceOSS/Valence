/**
 * How much a seed artist counts for: a base for being a seed at all, more the more it has been
 * played, up to a limit, so one artist on repeat does not drown out the rest.
 *
 * @param plays - How often their songs have been played.
 * @param rank - Where they stand among the seeds, the most listened to first.
 * @returns The seed's weight.
 */
const seedWeightOf = (plays: number, rank: number): number =>
  1 + Math.min(1.4, Math.log10(plays + 1) * 0.4) + Math.max(0, 0.5 - rank * 0.02);

export { seedWeightOf };
