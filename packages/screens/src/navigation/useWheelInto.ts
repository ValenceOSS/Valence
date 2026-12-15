import { useEffect } from 'react';
import type { RefObject } from 'react';

const SCROLLS_ITSELF =
  '[role="dialog"], [role="menu"], [role="listbox"], [data-radix-popper-content-wrapper]';

const LINE = 16;

/**
 * Turns a wheel or a trackpad anywhere on a page that fills the window into a scroll of the one box
 * inside it that scrolls, so the page reads as one long page wherever the pointer rests — over the
 * bar at the top, the heading, or the margin beside the card — rather than only over the box. A
 * wheel over the box itself, or over anything floating above the page, such as a menu or a dialog,
 * is left to scroll that, as it would anyway.
 *
 * @param holder - What holds the box, which is the scroll fade inside it.
 */
const useWheelInto = (holder: RefObject<HTMLElement | null>): void => {
  useEffect(() => {
    const onWheel = (event: WheelEvent) => {
      const box = holder.current?.querySelector<HTMLElement>('[data-slot="scroll-fade"]');
      const over = event.target;

      if (
        box === null ||
        box === undefined ||
        event.ctrlKey ||
        !(over instanceof Element) ||
        box.contains(over) ||
        over.closest(SCROLLS_ITSELF) !== null
      ) {
        return;
      }

      const by = event.deltaMode === 1 ? LINE : event.deltaMode === 2 ? box.clientHeight : 1;

      box.scrollBy({ top: event.deltaY * by, left: 0 });
    };

    window.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      window.removeEventListener('wheel', onWheel);
    };
  }, [holder]);
};

export { useWheelInto };
