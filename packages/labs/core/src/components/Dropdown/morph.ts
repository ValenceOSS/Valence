type Side = 'top' | 'bottom' | 'left' | 'right';

const sideOf = (m: DOMRect, r: DOMRect): Side => {
  if (m.top >= r.bottom - 2) return 'bottom';
  if (m.bottom <= r.top + 2) return 'top';
  if (m.left >= r.right - 8) return 'right';
  return 'left';
};

const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/** How round to clip a menu partway through growing: its own corner, eased down because a clip's circular corner cuts deeper than the menu's squircle. */
const cornerOf = (el: HTMLElement) =>
  (Number.parseFloat(getComputedStyle(el).borderTopLeftRadius) || 14) * 0.6;

const overFrames = (el: HTMLElement, m: DOMRect, r: DOMRect, rad: number): Keyframe[] => {
  const s = {
    l: Math.max(r.left, m.left),
    r: Math.min(r.right, m.right),
    t: Math.max(r.top, m.top),
    b: Math.min(r.bottom, m.bottom),
  };
  const frame = (pw: number, ph: number, rr: number, scale: number, offset: number): Keyframe => {
    const L = lerp(s.l, m.left, pw);
    const R = lerp(s.r, m.right, pw);
    const T = lerp(s.t, m.top, ph);
    const B = lerp(s.b, m.bottom, ph);
    return {
      offset,
      transform: `scale(${scale})`,
      clipPath: `inset(${T - m.top}px ${m.right - R}px ${m.bottom - B}px ${L - m.left}px round ${rr}px)`,
    };
  };
  el.style.setProperty(
    'transform-origin',
    `${(s.l + s.r) / 2 - m.left}px ${(s.t + s.b) / 2 - m.top}px`,
  );
  return [
    frame(0, 0, rad, 0.99, 0),
    frame(0.7, 0.35, (rad + cornerOf(el)) / 2, 0.995, 0.3),
    frame(1, 1, 0, 1, 1),
  ];
};

const overlaps = (m: DOMRect, r: DOMRect) =>
  m.top < r.bottom - 2 && m.bottom > r.top + 2 && m.left < r.right && m.right > r.left;

const growFrames = (el: HTMLElement, trigger: HTMLElement): Keyframe[] => {
  const m = el.getBoundingClientRect();
  const r = trigger.getBoundingClientRect();
  if (overlaps(m, r))
    return overFrames(
      el,
      m,
      r,
      Number.parseFloat(getComputedStyle(trigger).borderTopLeftRadius) || 10,
    );
  const side = sideOf(m, r);
  const vertical = side === 'top' || side === 'bottom';
  const rad = Number.parseFloat(getComputedStyle(trigger).borderTopLeftRadius) || 10;
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  const nested = trigger.closest('.dd-popup') !== null;
  const edge = side === 'right' ? m.left : m.right;
  const s =
    nested && !vertical
      ? {
          l: side === 'right' ? edge : edge - 12,
          r: side === 'right' ? edge + 12 : edge,
          t: r.top,
          b: r.bottom,
        }
      : {
          l: cx - r.width * 0.3,
          r: cx + r.width * 0.3,
          t: cy - r.height * 0.3,
          b: cy + r.height * 0.3,
        };
  const frame = (pw: number, ph: number, rr: number, scale: number, offset: number): Keyframe => {
    const L = lerp(s.l, m.left, pw);
    const R = lerp(s.r, m.right, pw);
    const T = lerp(s.t, m.top, ph);
    const B = lerp(s.b, m.bottom, ph);
    const w = R - L;
    const h = B - T;
    let tx = 0;
    let ty = 0;
    let clip = '';
    if (side === 'bottom') {
      ty = T - m.top;
      clip = `inset(0px ${m.right - R}px ${m.height - h}px ${L - m.left}px round ${rr}px)`;
    }
    if (side === 'top') {
      ty = B - m.bottom;
      clip = `inset(${m.height - h}px ${m.right - R}px 0px ${L - m.left}px round ${rr}px)`;
    }
    if (side === 'right') {
      tx = L - m.left;
      clip = `inset(${T - m.top}px ${m.width - w}px ${m.bottom - B}px 0px round ${rr}px)`;
    }
    if (side === 'left') {
      tx = R - m.right;
      clip = `inset(${T - m.top}px 0px ${m.bottom - B}px ${m.width - w}px round ${rr}px)`;
    }
    return { offset, transform: `translate(${tx}px, ${ty}px) scale(${scale})`, clipPath: clip };
  };
  el.style.setProperty(
    'transform-origin',
    nested && !vertical ? `${edge - m.left}px ${cy - m.top}px` : `${cx - m.left}px ${cy - m.top}px`,
  );
  const half = (rad + cornerOf(el)) / 2;
  const mid = vertical ? frame(0.7, 0.35, half, 0.97, 0.3) : frame(0.35, 0.7, half, 0.97, 0.3);
  return [frame(0, 0, rad, 0.94, 0), mid, frame(1, 1, 0, 1, 1)];
};

const bounce = () => {
  const cs = getComputedStyle(document.documentElement);
  const ease = cs.getPropertyValue('--bounce-ease').trim();
  const [x1 = 0.34, y1 = 1.56, x2 = 0.64, y2 = 1] = (ease.match(/-?\d*\.?\d+/g) ?? []).map(Number);
  const dur = Number.parseFloat(cs.getPropertyValue('--bounce-dur')) * 1000 || 450;
  return { ease, mirrored: `cubic-bezier(${1 - x2}, ${1 - y2}, ${1 - x1}, ${1 - y1})`, dur };
};

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const contentOf = (el: HTMLElement) =>
  [...el.children].filter(
    (c): c is HTMLElement => c instanceof HTMLElement && !c.classList.contains('dd-hl'),
  );

const resetContent = (el: HTMLElement) => {
  contentOf(el).forEach((c) =>
    c.getAnimations().forEach((a) => {
      if (a instanceof CSSAnimation) {
        a.currentTime = 0;
        a.play();
      } else a.cancel();
    }),
  );
};

const openMorph = (el: HTMLElement, trigger: HTMLElement) => {
  el.getAnimations().forEach((a) => a.cancel());
  resetContent(el);
  if (reduced()) {
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: 'ease-out' });
    return;
  }
  const { ease, dur } = bounce();
  const frames = growFrames(el, trigger);
  el.animate(frames, { duration: dur * 0.66, easing: ease });
};

const closeMorph = (el: HTMLElement, trigger: HTMLElement) => {
  el.getAnimations().forEach((a) => a.cancel());
  if (reduced())
    return el.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 120,
      easing: 'ease-out',
      fill: 'forwards',
    });
  const { mirrored, dur } = bounce();
  const cd = dur * 0.45;
  contentOf(el).forEach((c) =>
    c.animate([{ opacity: 0, offset: 1 }], {
      duration: cd * 0.35,
      delay: cd * 0.65,
      easing: 'ease-out',
      fill: 'forwards',
    }),
  );
  const frames = growFrames(el, trigger)
    .reverse()
    .map((k) => ({ ...k, offset: 1 - Number(k.offset) }));
  return el.animate(frames, { duration: cd, easing: mirrored, fill: 'forwards' });
};

export { closeMorph, openMorph, overlaps };

const recent = new Map<string, { el: HTMLElement; rect: DOMRect; at: number }>();

const subOpen = (el: HTMLElement, trigger: HTMLElement, parent: string) => {
  el.getAnimations().forEach((a) => a.cancel());
  resetContent(el);
  const sibling = [
    ...document.querySelectorAll<HTMLElement>(`.dd-popup[data-parent="${CSS.escape(parent)}"]`),
  ].find((x) => x !== el);
  const prev = recent.get(parent);
  const live = sibling
    ? { el: sibling, rect: sibling.getBoundingClientRect(), at: performance.now() }
    : prev && prev.el !== el && performance.now() - prev.at < 350
      ? prev
      : undefined;
  if (live) {
    live.el.style.setProperty('visibility', 'hidden');
    live.el.getAnimations().forEach((a) => a.finish());
    recent.delete(parent);
  }
  if (reduced()) {
    el.animate([{ opacity: 0, offset: 0 }], { duration: 120, easing: 'ease-out' });
    return;
  }
  const m = el.getBoundingClientRect();
  if (!live) {
    const toRight = m.left >= trigger.getBoundingClientRect().left;
    el.animate([{ opacity: 0, transform: `translateX(${toRight ? -6 : 6}px)`, offset: 0 }], {
      duration: 160,
      easing: 'cubic-bezier(.23,1,.32,1)',
    });
    return;
  }
  const from = live.rect;
  const sx = Math.max(1, from.width / m.width);
  const sy = Math.max(1, from.height / m.height);
  const cw = Math.max(0, m.width - from.width);
  const ch = Math.max(0, m.height - from.height);
  el.style.setProperty('transform-origin', '0 0');
  el.animate(
    [
      {
        offset: 0,
        transform: `translate(${from.left - m.left}px, ${from.top - m.top}px) scale(${sx}, ${sy})`,
        clipPath: `inset(0px ${cw}px ${ch}px 0px round ${cornerOf(el)}px)`,
      },
      { offset: 1, transform: 'none', clipPath: 'inset(0px 0px 0px 0px round 0px)' },
    ],
    { duration: 220, easing: 'cubic-bezier(.23,1,.32,1)' },
  );
};

const subClose = (el: HTMLElement, parent: string) => {
  if (el.style.visibility !== 'hidden')
    recent.set(parent, { el, rect: el.getBoundingClientRect(), at: performance.now() });
  el.getAnimations().forEach((a) => a.cancel());
  if (reduced())
    return el.animate([{ opacity: 0, offset: 1 }], {
      duration: 100,
      easing: 'ease-out',
      fill: 'forwards',
    });
  contentOf(el).forEach((c) =>
    c.animate([{ opacity: 0, offset: 1 }], { duration: 90, easing: 'ease-out', fill: 'forwards' }),
  );
  return el.animate(
    [
      { opacity: 1, offset: 0.7 },
      { opacity: 0, offset: 1 },
    ],
    { duration: 240, easing: 'ease-out', fill: 'forwards' },
  );
};

export { subClose, subOpen };

const pointFrames = (el: HTMLElement, x: number, y: number): Keyframe[] => {
  const m = el.getBoundingClientRect();
  const frame = (p: number, scale: number, offset: number): Keyframe => {
    const L = lerp(x - 2, m.left, p);
    const R = lerp(x + 2, m.right, p);
    const T = lerp(y - 2, m.top, p);
    const B = lerp(y + 2, m.bottom, p);
    return {
      offset,
      transform: `scale(${scale})`,
      clipPath: `inset(${T - m.top}px ${m.right - R}px ${m.bottom - B}px ${L - m.left}px round ${lerp(4, cornerOf(el), p)}px)`,
    };
  };
  el.style.setProperty('transform-origin', `${x - m.left}px ${y - m.top}px`);
  return [frame(0, 0.96, 0), frame(0.55, 0.98, 0.3), frame(1, 1, 1)];
};

const openAt = (el: HTMLElement, x: number, y: number) => {
  el.getAnimations().forEach((a) => a.cancel());
  resetContent(el);
  if (reduced()) {
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: 'ease-out' });
    return;
  }
  const { ease, dur } = bounce();
  el.animate(pointFrames(el, x, y), { duration: dur * 0.66, easing: ease });
};

const closeAt = (el: HTMLElement, x: number, y: number) => {
  el.getAnimations().forEach((a) => a.cancel());
  if (reduced())
    return el.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 120,
      easing: 'ease-out',
      fill: 'forwards',
    });
  const { mirrored, dur } = bounce();
  const cd = dur * 0.45;
  contentOf(el).forEach((c) =>
    c.animate([{ opacity: 0, offset: 1 }], {
      duration: cd * 0.35,
      delay: cd * 0.65,
      easing: 'ease-out',
      fill: 'forwards',
    }),
  );
  const frames = pointFrames(el, x, y)
    .reverse()
    .map((k) => ({ ...k, offset: 1 - Number(k.offset) }));
  return el.animate(frames, { duration: cd, easing: mirrored, fill: 'forwards' });
};

export { closeAt, openAt };
