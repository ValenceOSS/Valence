import { useLayoutEffect } from 'react';
import type { RefObject } from 'react';

type ScrollHeldParts = {
  scroller: RefObject<HTMLElement | null>;
  content: RefObject<HTMLElement | null>;
  spacer: RefObject<HTMLElement | null>;
};

/**
 * Keeps a scrolled list where it is while what it holds gets shorter — a folder in it closing, say,
 * while it is scrolled to the end — rather than letting the browser pull everything above down to
 * fill the gap, which moves the very row that was pressed out from under the pointer. Room is kept
 * at the end for as long as it is needed to hold the place, and given back as the list is scrolled
 * up, so nothing is ever left to scroll down into.
 *
 * @param parts - The element that scrolls, what it holds, and an empty element after that to keep
 *   the room in.
 */
const useScrollHeldAsItShrinks = ({ scroller, content, spacer }: ScrollHeldParts): void => {
  useLayoutEffect(() => {
    const scrolled = scroller.current;
    const held = content.current;
    const room = spacer.current;

    if (
      scrolled === null ||
      held === null ||
      room === null ||
      typeof ResizeObserver === 'undefined'
    ) {
      return undefined;
    }

    let top = scrolled.scrollTop;

    const fit = () => {
      const kept = room.offsetHeight;
      const without = scrolled.scrollHeight - kept;
      const needed = Math.max(0, Math.ceil(top + scrolled.clientHeight - without));

      if (needed !== kept) {
        room.style.height = `${needed.toString()}px`;
      }
    };

    const onScroll = () => {
      top = scrolled.scrollTop;
      fit();
    };

    const watcher = new ResizeObserver(() => {
      fit();

      if (scrolled.scrollTop !== top) {
        scrolled.scrollTop = top;
      }
    });

    watcher.observe(held);
    scrolled.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      watcher.disconnect();
      scrolled.removeEventListener('scroll', onScroll);
    };
  }, [scroller, content, spacer]);
};

export { useScrollHeldAsItShrinks };
