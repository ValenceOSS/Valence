import { lerp } from "@ValenceLabs/core/animations/lerp";
import { cornerOf } from "@ValenceLabs/core/animations/cornerOf";

/** The frames a popup grows by out of a single point. */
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
  el.style.setProperty("transform-origin", `${x - m.left}px ${y - m.top}px`);
  return [frame(0, 0.96, 0), frame(0.55, 0.98, 0.3), frame(1, 1, 1)];
};

export { pointFrames };
