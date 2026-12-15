import { useRef } from 'react';
import type { RefObject } from 'react';

type Pull = {
  clientY: number;
  timeStamp: number;
  pointerId: number;
  currentTarget: { setPointerCapture: (pointerId: number) => void };
};

const DISMISS_DISTANCE = 140;

const DISMISS_SPEED = 0.6;

const STILL_DISTANCE = 4;

const SETTLE = { duration: 220, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' } as const;

/**
 * Lets a sheet be pulled down by its grabber, following the pointer one to one and either lowering
 * it away or settling it back once let go; a press that never moved lowers it too.
 *
 * @param panel - The sheet that moves.
 * @param onLower - Told to lower the sheet away.
 * @param isStill - Whether the sheet should stay where it is however it is pulled, for reduced motion.
 * @returns What the grabber does with the pointer.
 */
const useSheetDrag = (
  panel: RefObject<HTMLElement | null>,
  onLower: () => void,
  isStill: boolean,
): {
  onPointerDown: (event: Pull) => void;
  onPointerMove: (event: Pull) => void;
  onPointerUp: (event: Pull) => void;
  onPointerCancel: () => void;
} => {
  const start = useRef<{ y: number; at: number } | null>(null);
  const moved = useRef(0);

  const place = (distance: number) => {
    if (distance === 0) {
      panel.current?.style.removeProperty('translate');
    } else {
      panel.current?.style.setProperty('translate', `0 ${String(distance)}px`);
    }
  };

  const settle = () => {
    const from = moved.current;

    place(0);

    if (from > 0 && panel.current !== null) {
      panel.current.animate([{ translate: `0 ${String(from)}px` }, { translate: '0 0' }], SETTLE);
    }
  };

  return {
    onPointerDown: (event) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      start.current = { y: event.clientY, at: event.timeStamp };
      moved.current = 0;
    },
    onPointerMove: (event) => {
      if (start.current === null || isStill) {
        return;
      }

      moved.current = Math.max(0, event.clientY - start.current.y);
      place(moved.current);
    },
    onPointerUp: (event) => {
      if (start.current === null) {
        return;
      }

      const elapsed = Math.max(1, event.timeStamp - start.current.at);
      const distance = moved.current;

      start.current = null;

      if (
        distance < STILL_DISTANCE ||
        distance > DISMISS_DISTANCE ||
        distance / elapsed > DISMISS_SPEED
      ) {
        onLower();

        return;
      }

      settle();
    },
    onPointerCancel: () => {
      start.current = null;
      settle();
    },
  };
};

export { useSheetDrag };
