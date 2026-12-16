import type { MediaSummary } from '@ValenceContracts/schemas/Library';

/**
 * Drops the second and later appearance of anything, keeping the order it was given in.
 *
 * @param items - What might hold the same thing twice.
 * @returns Each thing once.
 */
const eachOnce = (items: readonly MediaSummary[]): MediaSummary[] => [
  ...new Map(items.map((media) => [media.id, media])).values(),
];

export { eachOnce };
