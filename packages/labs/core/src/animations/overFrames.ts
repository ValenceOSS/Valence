import { lerp } from "@ValenceLabs/core/animations/lerp";
import { cornerOf } from "@ValenceLabs/core/animations/cornerOf";

/** The frames a popup grows by when it opens over its own trigger rather than beside it. */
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
    "transform-origin",
    `${(s.l + s.r) / 2 - m.left}px ${(s.t + s.b) / 2 - m.top}px`,
  );
  return [
    frame(0, 0, rad, 0.99, 0),
    frame(0.7, 0.35, (rad + cornerOf(el)) / 2, 0.995, 0.3),
    frame(1, 1, 0, 1, 1),
  ];
};

export { overFrames };
