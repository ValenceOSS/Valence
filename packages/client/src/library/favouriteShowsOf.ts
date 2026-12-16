import { showIdOf } from '@ValenceClient/library/showIdOf';
import { STARTED_AFTER_SECONDS } from '@ValenceContracts/schemas/WatchProgress';
import type { MediaSummary } from '@ValenceContracts/schemas/Library';
import type { WatchProgress } from '@ValenceContracts/schemas/WatchProgress';

type FavouriteShow = {
  libraryId: string;
  showId: string;
  lastWatched: MediaSummary;
};

type Tally = FavouriteShow & { watched: number; lastAtMs: number };

/**
 * The programmes somebody watches most, read from the episodes they have watched: the one with the
 * most episodes watched first, and between two with as many, the one watched last.
 *
 * @param watched - The episodes and films they have played.
 * @param progress - How far through each thing they are, and when they last were.
 * @param count - How many programmes to give back.
 * @returns The programmes, each with the library it is in and the episode watched last.
 */
const favouriteShowsOf = (
  watched: readonly MediaSummary[],
  progress: Map<string, WatchProgress>,
  count: number,
): FavouriteShow[] => {
  const tallies = new Map<string, Tally>();

  for (const media of watched) {
    const showId = showIdOf(media);
    const seen = progress.get(media.id);

    if (
      showId === null ||
      seen === undefined ||
      (!seen.isFinished && seen.positionSeconds < STARTED_AFTER_SECONDS)
    ) {
      continue;
    }

    const atMs = Date.parse(seen.updatedAt) || 0;
    const key = [media.libraryId, showId].join(' ');
    const tally = tallies.get(key);

    if (tally === undefined) {
      tallies.set(key, {
        libraryId: media.libraryId,
        showId,
        lastWatched: media,
        watched: 1,
        lastAtMs: atMs,
      });

      continue;
    }

    tally.watched += 1;

    if (atMs > tally.lastAtMs) {
      tally.lastAtMs = atMs;
      tally.lastWatched = media;
    }
  }

  return [...tallies.values()]
    .sort((left, right) => right.watched - left.watched || right.lastAtMs - left.lastAtMs)
    .slice(0, count)
    .map(({ libraryId, showId, lastWatched }) => ({ libraryId, showId, lastWatched }));
};

export type { FavouriteShow };

export { favouriteShowsOf };
