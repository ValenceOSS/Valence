import { useSyncExternalStore } from 'react';

type FrontPlayer = 'music' | 'audiobook' | null;

let front: FrontPlayer = null;

const listeners = new Set<() => void>();

/**
 * Says which player somebody started last, the music or the audiobook, so the foot of the page
 * shows that one's bar.
 *
 * @param player - The player just started.
 */
const setFrontPlayer = (player: Exclude<FrontPlayer, null>): void => {
  if (front === player) {
    return;
  }

  front = player;

  for (const listener of listeners) {
    listener();
  }
};

/**
 * Starts listening for the player in front changing.
 *
 * @param listener - What to call when it does.
 * @returns A way to stop.
 */
const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

/**
 * Reads which player somebody started last, or nothing before either has played.
 *
 * @returns The player in front.
 */
const useFrontPlayer = (): FrontPlayer =>
  useSyncExternalStore(
    subscribe,
    () => front,
    () => front,
  );

export type { FrontPlayer };

export { setFrontPlayer, useFrontPlayer };
