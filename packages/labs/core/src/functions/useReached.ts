import { useEffect, useState } from "react";
import type { RefObject } from "react";

type Reach = {
  amount?: number | undefined;
  margin?: `${number}px` | undefined;
};

/**
 * Whether the page has been scrolled far enough to reach something: true once it comes into view,
 * and kept true while it sits above the window, so what has been read stays shown on the way down
 * and is only put back once it leaves by the bottom again.
 *
 * @param ref - The element to watch.
 * @param reach - How much of it must be in view, and how far the edges of the window are moved in.
 * @returns Whether it has been reached.
 */
const useReached = (
  ref: RefObject<Element | null>,
  { amount = 0, margin = "0px" }: Reach = {},
): boolean => {
  const [isReached, setIsReached] = useState(false);

  useEffect(() => {
    const element = ref.current;

    if (element === null) {
      return undefined;
    }

    const watching = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);

        if (entry === undefined) {
          return;
        }

        if (entry.isIntersecting && entry.intersectionRatio >= amount) {
          setIsReached(true);
        } else if (
          !entry.isIntersecting &&
          entry.boundingClientRect.top >= (entry.rootBounds?.bottom ?? window.innerHeight)
        ) {
          setIsReached(false);
        }
      },
      { rootMargin: margin, threshold: [0, amount] },
    );

    watching.observe(element);

    return () => {
      watching.disconnect();
    };
  }, [ref, amount, margin]);

  return isReached;
};

export { useReached };
