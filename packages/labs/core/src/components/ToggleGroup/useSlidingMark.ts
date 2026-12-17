import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';

const placeUnder = (group: HTMLElement, el: HTMLElement, target: string) => {
  const on = group.querySelector<HTMLElement>(target);
  if (on === null) {
    el.style.setProperty('opacity', '0');
    return;
  }
  el.style.setProperty('opacity', '1');
  el.style.setProperty('width', `${on.offsetWidth}px`);
  el.style.setProperty('height', `${on.offsetHeight}px`);
  el.style.setProperty('translate', `${on.offsetLeft}px ${on.offsetTop}px`);
};

const placeStill = (group: HTMLElement, el: HTMLElement, target: string) => {
  el.dataset.still = '';
  placeUnder(group, el, target);
  requestAnimationFrame(() => delete el.dataset.still);
};

/** Keeps a mark under the pressed segment of a group, sliding it there when the choice changes. */
const useSlidingMark = (
  root: RefObject<HTMLElement | null>,
  key: string,
  target = ':scope > [data-pressed]',
) => {
  const mark = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);
  useLayoutEffect(() => {
    const group = root.current;
    const el = mark.current;
    if (group === null || el === null) return;
    if (placed.current) placeUnder(group, el, target);
    else placeStill(group, el, target);
    placed.current = true;
  }, [root, key, target]);
  useLayoutEffect(() => {
    const group = root.current;
    const el = mark.current;
    if (placed.current && group !== null && el !== null) placeUnder(group, el, target);
  });
  useEffect(() => {
    const group = root.current;
    const el = mark.current;
    if (group === null || el === null) return;
    const seen = new Set<Element>();
    const sizes = new ResizeObserver((entries) => {
      const fresh = entries.every((e) => !seen.has(e.target));
      entries.forEach((e) => seen.add(e.target));
      if (!fresh) placeUnder(group, el, target);
    });
    sizes.observe(group);
    [...group.children].forEach((child) => {
      if (child !== el) sizes.observe(child);
    });
    const flips = new MutationObserver(() => placeStill(group, el, target));
    flips.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['dir'],
      subtree: true,
    });
    const presses = new MutationObserver(() => placeUnder(group, el, target));
    presses.observe(group, { attributes: true, attributeFilter: ['data-pressed'], subtree: true });
    return () => {
      sizes.disconnect();
      flips.disconnect();
      presses.disconnect();
    };
  }, [root, target]);
  return mark;
};

export { useSlidingMark };
