import { useCallback, useState } from 'react';

/**
 * Follows how tall an element is drawn, for something that needs its height as a number.
 *
 * @returns A ref for the element, and its height, or null until it has been measured.
 */
const useMeasuredHeight = () => {
  const [height, setHeight] = useState<number | null>(null);
  const ref = useCallback((element: HTMLElement | null) => {
    if (element === null || typeof ResizeObserver === 'undefined') {
      return undefined;
    }

    const watcher = new ResizeObserver(([entry]) => {
      if (entry !== undefined) {
        setHeight(Math.floor(entry.contentRect.height));
      }
    });

    watcher.observe(element);

    return () => {
      watcher.disconnect();
    };
  }, []);

  return { ref, height };
};

export { useMeasuredHeight };
