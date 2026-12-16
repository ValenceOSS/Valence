import { STARTED_AFTER_SECONDS } from '@ValenceContracts/schemas/WatchProgress';
import type { WatchProgress } from '@ValenceContracts/schemas/WatchProgress';

/**
 * Decides whether somebody has watched anything yet: finished something, or got far enough into it
 * to be offered it again, so a few seconds of something opened and closed do not count.
 *
 * @param progress - Their progress, by title.
 * @returns Whether they have.
 */
const hasWatchedAnything = (progress: ReadonlyMap<string, WatchProgress>): boolean =>
  [...progress.values()].some(
    (entry) => entry.isFinished || entry.positionSeconds >= STARTED_AFTER_SECONDS,
  );

export { hasWatchedAnything };
