import { useState } from 'react';
import { useScroll } from 'motion/react';
import { thePageScroller } from '@ValenceUI/thePageScroller';

/**
 * How far the page has scrolled, as motion values, followed in whatever scrolls it: the window, or
 * the body where the page scrolls there.
 *
 * @returns Motion's scroll values for the page.
 */
const usePageScroll = (): ReturnType<typeof useScroll> => {
  const [options] = useState(() => {
    const page = thePageScroller();

    return page === null ? undefined : { container: { current: page } };
  });

  return useScroll(options);
};

export { usePageScroll };
