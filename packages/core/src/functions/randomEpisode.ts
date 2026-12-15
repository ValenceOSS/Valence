import type { MediaSummary } from '@ValenceContracts/schemas/Library';

/**
 * Picks an episode of a programme at random, for shuffling through it: any numbered episode not yet
 * played in this shuffle, and never a special, since specials sit in season nought outside the
 * story.
 *
 * @param items - The programme's episodes.
 * @param played - The episodes already played in this shuffle, the one on now among them.
 * @param pick - Where the chance comes from, a number from nought up to one.
 * @returns An episode, or null once every episode has had its turn.
 */
const randomEpisode = (
  items: readonly MediaSummary[],
  played: ReadonlySet<string>,
  pick: () => number = Math.random,
): MediaSummary | null => {
  const choices = items.filter(
    (item) =>
      !played.has(item.id) &&
      item.seasonNumber !== 0 &&
      item.episodeNumber !== null &&
      item.episodeNumber !== undefined,
  );

  return choices[Math.min(Math.floor(pick() * choices.length), choices.length - 1)] ?? null;
};

export { randomEpisode };
