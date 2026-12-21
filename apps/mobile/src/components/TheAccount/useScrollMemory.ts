import { useRef } from 'react';

/**
 * Keeps how far down each page of a screen that shows several in turn was left, so going back to
 * one finds it where it was, and opening one afresh starts it at its top.
 *
 * @returns `onScrolledTo`, to be told how far the screen is scrolled, `leave`, which keeps where
 *   the page showing was left and says how far down the next is to be shown and how far the screen
 *   moves to get there, and `keptAt`, which says how far down a page was left.
 */
const useScrollMemory = () => {
  const scrolledTo = useRef(0);
  const kept = useRef(new Map<string, number>());

  const onScrolledTo = (y: number) => {
    scrolledTo.current = y;
  };

  const leave = (from: string, to: string, isAhead: boolean) => {
    const was = scrolledTo.current;

    kept.current.set(from, was);

    const at = isAhead ? 0 : (kept.current.get(to) ?? 0);

    return { at, moves: at - was };
  };

  const keptAt = (page: string) => kept.current.get(page) ?? 0;

  return { onScrolledTo, leave, keptAt };
};

export { useScrollMemory };
