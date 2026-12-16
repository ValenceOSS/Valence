import { useRef } from 'react';

/**
 * Keeps how far down each page of a screen that shows several in turn was left, so going back to
 * one finds it where it was, and opening one afresh starts it at its top.
 *
 * @returns `onScrolledTo`, to be told how far the screen is scrolled, and `leave`, which keeps where
 *   the page showing was left and says how far down the next is to be shown and how far the screen
 *   moves to get there.
 */
const useScrollMemory = () => {
  const scrolledTo = useRef(0);
  const keptAt = useRef(new Map<string, number>());

  const onScrolledTo = (y: number) => {
    scrolledTo.current = y;
  };

  const leave = (from: string, to: string, isAhead: boolean) => {
    const was = scrolledTo.current;

    keptAt.current.set(from, was);

    const at = isAhead ? 0 : (keptAt.current.get(to) ?? 0);

    return { at, moves: at - was };
  };

  return { onScrolledTo, leave };
};

export { useScrollMemory };
