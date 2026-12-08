import { useEffect, useRef, useState } from 'react';
import type { SideScrollbarProps } from './SideScrollbar.types';

/**
 * A scrollbar beneath a table too wide for its space, for moving it sideways with a mouse that has
 * no way to scroll sideways itself. The table keeps its own scrollbars hidden so its faded edges can
 * say there is more, and a scrollbar of its own would sit under the bottom fade, so this one sits
 * below it instead and moves with it either way: dragging the bar scrolls the table, and scrolling
 * the table moves the bar. It is as wide as the table's rows, and leaves nothing behind when they
 * fit.
 *
 * @param containerRef - The table's scrolling box.
 */
const SideScrollbar = ({ containerRef }: SideScrollbarProps) => {
  const bar = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState<number | null>(null);

  useEffect(() => {
    const box = containerRef.current;

    if (box === null) {
      return;
    }

    const measure = () => {
      setWidth(box.scrollWidth > box.clientWidth + 1 ? box.scrollWidth : null);
    };

    const follow = () => {
      if (bar.current !== null && bar.current.scrollLeft !== box.scrollLeft) {
        bar.current.scrollLeft = box.scrollLeft;
      }
    };

    measure();
    box.addEventListener('scroll', follow, { passive: true });

    const watcher = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);

    watcher?.observe(box);

    for (const child of box.children) {
      watcher?.observe(child);
    }

    return () => {
      box.removeEventListener('scroll', follow);
      watcher?.disconnect();
    };
  }, [containerRef]);

  if (width === null) {
    return null;
  }

  return (
    <div
      ref={bar}
      data-slot="side-scrollbar"
      aria-hidden
      className="valence-scrollbar h-3 shrink-0 overflow-x-auto overflow-y-hidden"
      onScroll={(event) => {
        const box = containerRef.current;

        if (box !== null && box.scrollLeft !== event.currentTarget.scrollLeft) {
          box.scrollLeft = event.currentTarget.scrollLeft;
        }
      }}
    >
      <div className="h-px" style={{ width }} />
    </div>
  );
};

SideScrollbar.displayName = 'SideScrollbar';

export { SideScrollbar };
