import type { RefObject } from 'react';

const restingRect = (el: Element): DOMRect => {
  const r = el.getBoundingClientRect();
  const transform = getComputedStyle(el).transform;
  if (transform === 'none' || transform === '') return r;
  const n = (transform.slice(transform.indexOf('(') + 1).match(/-?[\d.]+(?:e-?\d+)?/gu) ?? []).map(
    Number,
  );
  const [a = 1, b = 0, c = 0, d = 1] = transform.startsWith('matrix3d')
    ? [n[0], n[1], n[4], n[5]]
    : n;
  const sx = Math.hypot(a, b);
  const sy = Math.hypot(c, d);
  if (sx === 0 || sy === 0 || (sx === 1 && sy === 1)) return r;
  const w = r.width / sx;
  const h = r.height / sy;
  return new DOMRect(r.x + r.width / 2 - w / 2, r.y + r.height / 2 - h / 2, w, h);
};

/** An anchor for a popup that measures its trigger as it rests, so a press that scales the trigger doesn't drag the popup along with it. */
const steadyAnchor = (trigger: RefObject<HTMLElement | null>) => ({
  getBoundingClientRect: () =>
    trigger.current === null ? new DOMRect() : restingRect(trigger.current),
  get contextElement() {
    return trigger.current ?? undefined;
  },
});

export { steadyAnchor };
