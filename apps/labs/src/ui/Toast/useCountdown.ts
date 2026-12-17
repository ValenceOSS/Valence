import { useEffect, useState } from 'react';

/** Counts down a toast's seconds, holding still while the pointer is over the toasts or the page is hidden, as the toast's own timer does. */
const useCountdown = (seconds: number | undefined, el: HTMLElement | null) => {
  const [left, setLeft] = useState(seconds ?? 0);
  const [held, setHeld] = useState(false);
  useEffect(() => setLeft(seconds ?? 0), [seconds]);
  useEffect(() => {
    const stack = el?.closest('.v-toaster') ?? el;
    if (seconds === undefined || stack === null || stack === undefined) return undefined;
    const hold = () => setHeld(true);
    const go = () => setHeld(false);
    const follow = () => setHeld(document.hidden);
    stack.addEventListener('pointerenter', hold);
    stack.addEventListener('pointerleave', go);
    document.addEventListener('visibilitychange', follow);
    return () => {
      stack.removeEventListener('pointerenter', hold);
      stack.removeEventListener('pointerleave', go);
      document.removeEventListener('visibilitychange', follow);
    };
  }, [seconds, el]);
  useEffect(() => {
    if (seconds === undefined || held) return undefined;
    const tick = setInterval(() => setLeft((was) => Math.max(0, was - 1)), 1000);
    return () => clearInterval(tick);
  }, [seconds, held]);
  return left;
};

export { useCountdown };
