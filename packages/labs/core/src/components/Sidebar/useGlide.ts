import { useLayoutEffect, useRef, type RefObject } from 'react';
import { reduced } from '@ValenceLabs/core/animations/reduced';

type Box = { x: number; y: number; w: number; h: number };

const EASE = 'cubic-bezier(.34,1.36,.64,1)';

const boxOf = (el: HTMLElement, frame: HTMLElement): Box => {
  const f = frame.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return {
    x: r.left - f.left + frame.scrollLeft,
    y: r.top - f.top + frame.scrollTop,
    w: r.width,
    h: r.height,
  };
};

/** Lets a mark that lives inside whichever item is lit glide there from where it last sat, as Motion's shared layout does in the app. */
const useGlide = (frame: RefObject<HTMLElement | null>, key: string) => {
  const mark = useRef<HTMLSpanElement | null>(null);
  const last = useRef<Box | null>(null);
  const remember = () => {
    if (mark.current !== null && frame.current !== null && mark.current.isConnected)
      last.current = boxOf(mark.current, frame.current);
  };
  useLayoutEffect(() => {
    const el = mark.current;
    const box = frame.current;
    const was = last.current;
    if (el === null || box === null) {
      last.current = null;
      return;
    }
    const now = boxOf(el, box);
    last.current = now;
    if (was === null || reduced()) return;
    if (
      Math.abs(was.x - now.x) < 0.5 &&
      Math.abs(was.y - now.y) < 0.5 &&
      Math.abs(was.w - now.w) < 0.5
    )
      return;
    el.animate(
      [
        {
          translate: `${was.x - now.x}px ${was.y - now.y}px`,
          width: `${was.w}px`,
          height: `${was.h}px`,
        },
        { translate: '0 0', width: `${now.w}px`, height: `${now.h}px` },
      ],
      { duration: 300, easing: EASE },
    );
  }, [frame, key]);
  return { mark, remember };
};

export { useGlide };
