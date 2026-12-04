import { useEffect, useState } from 'react';

const BEFORE_THE_END = '0px 0px 800px 0px';

/**
 * Asks for more whenever the end of a list scrolls near, for a list that loads a page at a time.
 *
 * @param hasMore - Whether there is more to load.
 * @param isLoading - Whether more is loading now.
 * @param loadMore - Loads the next page.
 * @returns What to give the element at the list's end, as its ref.
 */
const useLoadsMoreNearTheEnd = (
  hasMore: boolean,
  isLoading: boolean,
  loadMore: () => void,
): ((end: HTMLElement | null) => void) => {
  const [end, setEnd] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (end === null || !hasMore || isLoading || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const watching = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting === true) {
          loadMore();
        }
      },
      { rootMargin: BEFORE_THE_END },
    );

    watching.observe(end);

    return () => {
      watching.disconnect();
    };
  }, [end, hasMore, isLoading, loadMore]);

  return setEnd;
};

export { useLoadsMoreNearTheEnd };
