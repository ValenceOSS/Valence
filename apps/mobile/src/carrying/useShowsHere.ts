import { useCallback, useSyncExternalStore } from 'react';
import { THE_CARRIED } from '@ValenceMobile/carrying/THE_CARRIED';

/**
 * Whether a place shows the thing carried to it right now, read so that it changes in the same
 * moment as the layer above the screens, and only when this place's turn starts or ends.
 *
 * @param tag - What is carried.
 * @param id - The place.
 * @returns Whether it shows it.
 */
const useShowsHere = (tag: string, id: number): boolean =>
  useSyncExternalStore(
    THE_CARRIED.listen,
    useCallback(() => THE_CARRIED.now().holders.get(tag) === id, [tag, id]),
  );

export { useShowsHere };
