import { useEffect, useState } from 'react';
import { scrollerAbove } from '@ValenceLabs/core/functions/scrollerAbove';

/**
 * Whether something has been scrolled up out of sight, for anything that should appear only once it
 * has — a condensed bar standing in for a heading that has gone.
 *
 * Measured against the thing scrolling rather than against the window. Inside a dialog those are
 * not the same: content scrolls away under the dialog's own edge while staying comfortably within
 * the window, so a check against the window says nothing has moved and the bar never arrives.
 *
 * Where the page itself is what scrolls, both the asking and the measuring are done of the window
 * rather than of the root element. A page scrolled by the document announces it at the document, not
 * at the `<html>` element standing in for it, so a listener left on that element is never spoken to.
 * And the root element is no use to measure against either: its box climbs as the page is scrolled,
 * at the same rate as everything in it, so a mark within it is forever the same distance below its
 * top and never passes it however far down the page somebody goes. The top of the window stays where
 * it is, which is the whole point of it.
 *
 * Nothing has passed until something has actually been scrolled. A mark at the foot of artwork still
 * loading sits at the very top of the scroller, and a dialog growing into place can put it a fraction
 * above that, which would bring the bar up on a dialog nobody has touched.
 *
 * Hands back something to attach rather than taking a ref, because a dialog's contents are not
 * there until it opens. A ref object is the same object before and after that, so an effect
 * watching one runs once against nothing and never runs again; this is told the moment the element
 * appears, and told again when it goes.
 *
 * @returns What to attach to a sentinel at the foot of the heading, and whether it has gone.
 */
const useHasScrolledPast = (): {
  mark: (node: HTMLElement | null) => void;
  hasPassed: boolean;
} => {
  const [watched, setWatched] = useState<HTMLElement | null>(null);
  const [hasPassed, setHasPassed] = useState(false);

  useEffect(() => {
    if (watched === null) {
      setHasPassed(false);

      return;
    }

    const scroller = scrollerAbove(watched);
    const listensOn: Window | HTMLElement =
      scroller === document.documentElement ? window : scroller;

    let asked = 0;

    const read = () => {
      asked = 0;

      const above = listensOn === window ? 0 : scroller.getBoundingClientRect().top;

      setHasPassed(scroller.scrollTop > 0 && watched.getBoundingClientRect().top < above);
    };

    const ask = () => {
      if (asked === 0) {
        asked = requestAnimationFrame(read);
      }
    };

    read();
    listensOn.addEventListener('scroll', ask, { passive: true });

    return () => {
      listensOn.removeEventListener('scroll', ask);

      if (asked !== 0) {
        cancelAnimationFrame(asked);
      }
    };
  }, [watched]);

  return { mark: setWatched, hasPassed };
};

export { useHasScrolledPast };
