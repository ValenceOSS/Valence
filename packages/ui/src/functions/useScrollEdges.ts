import { useLayoutEffect, useState } from 'react';
import type { RefObject } from 'react';

const SLACK = 1;

/**
 * Which ends of a box that scrolls have more beyond them, read again as it scrolls or anything in
 * it changes size, with the mask that fades only those ends into nothing. Sideways, its ends are
 * its start and end, whichever way the page reads.
 *
 * @param scroller - The box that scrolls.
 * @param fade - How far into the box each end fades, in pixels.
 * @param isSideways - Whether it scrolls from side to side rather than up and down.
 * @returns Whether there is more before and after what shows, and the mask to fade the box by.
 */
const useScrollEdges = (
  scroller: RefObject<HTMLElement | null>,
  fade: number,
  isSideways = false,
) => {
  const [edges, setEdges] = useState({ isBefore: false, isAfter: false, isBackwards: false });

  useLayoutEffect(() => {
    const element = scroller.current;

    if (element === null) {
      return undefined;
    }

    const measure = () => {
      const scrolled = Math.abs(isSideways ? element.scrollLeft : element.scrollTop);
      const shown = isSideways ? element.clientWidth : element.clientHeight;
      const whole = isSideways ? element.scrollWidth : element.scrollHeight;
      const isBefore = scrolled > SLACK;
      const isAfter = scrolled + shown < whole - SLACK;
      const isBackwards = isSideways && getComputedStyle(element).direction === 'rtl';

      setEdges((was) =>
        was.isBefore === isBefore && was.isAfter === isAfter && was.isBackwards === isBackwards
          ? was
          : { isBefore, isAfter, isBackwards },
      );
    };

    measure();

    const watching = new ResizeObserver(measure);

    watching.observe(element);

    for (const child of element.children) {
      watching.observe(child);
    }

    element.addEventListener('scroll', measure, { passive: true });

    return () => {
      watching.disconnect();
      element.removeEventListener('scroll', measure);
    };
  }, [scroller, isSideways]);

  const towards = isSideways ? (edges.isBackwards ? 'left' : 'right') : 'bottom';
  const before = edges.isBefore ? fade : 0;
  const after = edges.isAfter ? fade : 0;

  return {
    isBefore: edges.isBefore,
    isAfter: edges.isAfter,
    maskImage: `linear-gradient(to ${towards}, ${edges.isBefore ? 'transparent' : 'black'} 0, black ${before.toString()}px, black calc(100% - ${after.toString()}px), ${edges.isAfter ? 'transparent' : 'black'} 100%)`,
  };
};

export { useScrollEdges };
