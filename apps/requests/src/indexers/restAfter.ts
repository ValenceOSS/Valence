import type { Pause } from '@ValenceRequests/indexers/Pause';
import { restOf } from '@ValenceRequests/indexers/restOf';

/**
 * How long an indexer rests after a failure. Most failures cost next to nothing, so it takes several
 * in a row before one rests it. A failure that carries a pause of its own rests it at once: for
 * exactly that long where the site asked for it, and otherwise for at least that long, growing with
 * each failure that follows.
 *
 * @param failures - How many failures in a row it has had, this one included.
 * @param pause - The pause the failure carries, where it carries one.
 * @param restsAfter - How many failures in a row rest it when none carries a pause.
 * @returns The rest in milliseconds, or null where it is asked again next time.
 */
const restAfter = (failures: number, pause: Pause | null, restsAfter: number): number | null => {
  if (pause === null) {
    return failures < restsAfter ? null : restOf(failures - restsAfter);
  }

  return pause.isExact || failures === 1 ? pause.ms : Math.max(pause.ms, restOf(failures - 2));
};

export { restAfter };
