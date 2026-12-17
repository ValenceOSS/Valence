import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react';

type Hold = { onConfirm: () => void; duration?: number | undefined };

const CONFIRMED_FOR = 1400;

/** Runs a press-and-hold: holding the pointer, Space or Enter down for the whole duration confirms, and letting go sooner cancels; returns whether it's being held or has just been confirmed, and the handlers to put on the button. */
const useHoldToConfirm = (hold: Hold | undefined) => {
  const [holding, setHolding] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const timer = useRef<number | null>(null);
  const settle = useRef<number | null>(null);
  const clear = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(
    () => () => {
      clear();
      if (settle.current !== null) window.clearTimeout(settle.current);
    },
    [],
  );
  if (hold === undefined) return { holding: false, confirmed: false, duration: 0, handlers: {} };
  const duration = hold.duration ?? 1200;
  const start = () => {
    if (timer.current !== null || confirmed) return;
    setHolding(true);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setHolding(false);
      setConfirmed(true);
      hold.onConfirm();
      settle.current = window.setTimeout(() => setConfirmed(false), CONFIRMED_FOR);
    }, duration);
  };
  const stop = () => {
    clear();
    setHolding(false);
  };
  const isHoldKey = (event: KeyboardEvent) => event.key === ' ' || event.key === 'Enter';
  return {
    holding,
    confirmed,
    duration,
    handlers: {
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        start();
      },
      onPointerUp: stop,
      onPointerCancel: stop,
      onLostPointerCapture: stop,
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        if (!isHoldKey(event)) return;
        event.preventDefault();
        if (!event.repeat) start();
      },
      onKeyUp: (event: KeyboardEvent<HTMLElement>) => {
        if (!isHoldKey(event)) return;
        event.preventDefault();
        stop();
      },
      onBlur: stop,
      onContextMenu: (event: MouseEvent<HTMLElement>) => event.preventDefault(),
    },
  };
};

export { useHoldToConfirm };
export type { Hold };
