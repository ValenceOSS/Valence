import { useContext, useState } from 'react';
import { useScroll } from 'motion/react';
import { thePageScroller } from '@ValenceLabs/core/functions/thePageScroller';
import { pageScrollerContext } from '@ValenceLabs/core/functions/pageScrollerContext';

/**
 * How far the page has scrolled, as motion values, followed in whatever scrolls it: the element a
 * surrounding scope names, the body where the page scrolls there, or the window.
 *
 * @returns Motion's scroll values for the page.
 */
const usePageScroll = (): ReturnType<typeof useScroll> => {
  const scoped = useContext(pageScrollerContext);
  const [options] = useState(() => {
    if (scoped !== null) {
      return { container: scoped };
    }

    const page = thePageScroller();

    return page === null ? undefined : { container: { current: page } };
  });

  return useScroll(options);
};

export { usePageScroll };
