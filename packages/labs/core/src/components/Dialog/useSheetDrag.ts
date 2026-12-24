import { useRef } from 'react';
import type { RefObject } from 'react';

type Pull = {
  clientY: number;
  timeStamp: number;
  pointerId: number;
  currentTarget: { setPointerCapture: (pointerId: number) => void };
};

const LOWER_AFTER = 140;

const LOWER_FASTER_THAN = 0.6;

const STILL_UNDER = 4;

const SETTLE = { duration: 220, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' } as const;

/**
 * Lets a sheet be pulled down by its grabber, following the pointer one to one, and lowers it once it is pulled far or fast enough, or tapped; anything less settles it back.
 *
 * @param panel - The sheet that moves.
 * @param onLower - Told to lower the sheet away.
 * @param isStill - Whether the sheet stays where it is however it is pulled, for reduced motion.
 * @returns Pointer handlers for the grabber.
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
    const el = panel.current;
    if (el === null) return;
    if (distance === 0) el.style.removeProperty('--pull');
    else el.style.setProperty('--pull', `${String(distance)}px`);
  };
  const letGo = () => {
    panel.current?.removeAttribute('data-pulled');
  };
  const settle = () => {
    const from = moved.current;
    letGo();
    place(0);
    if (from > 0) {
      panel.current?.animate([{ translate: `0 ${String(from)}px` }, { translate: '0 0' }], SETTLE);
    }
  };
  return {
    onPointerDown: (event) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      start.current = { y: event.clientY, at: event.timeStamp };
      moved.current = 0;
    },
    onPointerMove: (event) => {
      if (start.current === null || isStill) return;
      moved.current = Math.max(0, event.clientY - start.current.y);
      panel.current?.setAttribute('data-pulled', '');
      place(moved.current);
    },
    onPointerUp: (event) => {
      if (start.current === null) return;
      const elapsed = Math.max(1, event.timeStamp - start.current.at);
      const distance = moved.current;
      start.current = null;
      if (
        distance < STILL_UNDER ||
        distance > LOWER_AFTER ||
        distance / elapsed > LOWER_FASTER_THAN
      ) {
        letGo();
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
