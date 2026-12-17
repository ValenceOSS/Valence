import { useCallback, useLayoutEffect, useRef, type Ref } from 'react';
import { assignRef } from '@ValenceLabs/core/functions/assignRef';

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** An element's laid-out width, ignoring any transform such as the shrink of a press. */
const widthOf = (el: HTMLElement) =>
  Number.parseFloat(getComputedStyle(el).width) || el.offsetWidth;

/** A ref that eases an element's width to its new size whenever its content changes what that size is. */
const useWidthMorph = <T extends HTMLElement>(outer?: Ref<T>, on = true) => {
  const node = useRef<T | null>(null);
  const last = useRef<number | null>(null);
  const ref = useCallback(
    (el: T | null) => {
      node.current = el;
      assignRef(outer, el);
    },
    [outer],
  );
  useLayoutEffect(() => {
    const el = node.current;
    if (el === null || !on) return;
    const running = el.getAnimations().find((a) => a.id === 'v-width');
    const from = running ? widthOf(el) : last.current;
    running?.cancel();
    const to = widthOf(el);
    last.current = to;
    if (from === null || Math.abs(from - to) < 0.5 || reduced()) return;
    const anim = el.animate(
      [
        { width: `${from}px`, overflow: 'hidden' },
        { width: `${to}px`, overflow: 'hidden' },
      ],
      { duration: 220, easing: 'cubic-bezier(.23,1,.32,1)' },
    );
    anim.id = 'v-width';
  });
  return ref;
};

export { useWidthMorph };
