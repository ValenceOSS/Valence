import { useEffect, useRef, useState } from 'react';

/**
 * Whether a bar that sticks to the top of what scrolls it has stuck there, told by a marker drawn
 * just above it: once the marker has scrolled out of sight above, the bar is stuck.
 *
 * @returns The marker to draw above the bar, and whether the bar is stuck.
 */
const useIsStuck = () => {
  const stickRef = useRef<HTMLDivElement>(null);
  const [isStuck, setIsStuck] = useState(false);

  useEffect(() => {
    const marker = stickRef.current;

    if (marker === null || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const watcher = new IntersectionObserver(([entry]) => {
      if (entry !== undefined) {
        setIsStuck(
          !entry.isIntersecting && entry.boundingClientRect.top < (entry.rootBounds?.top ?? 0),
        );
      }
    });

    watcher.observe(marker);

    return () => {
      watcher.disconnect();
    };
  }, []);

  return { stickRef, isStuck };
};

export { useIsStuck };
