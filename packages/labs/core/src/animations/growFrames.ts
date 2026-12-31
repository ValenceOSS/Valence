import { overlaps } from "@ValenceLabs/core/animations/overlaps";
import { sideOf } from "@ValenceLabs/core/animations/sideOf";
import { lerp } from "@ValenceLabs/core/animations/lerp";
import { cornerOf } from "@ValenceLabs/core/animations/cornerOf";
import { overFrames } from "@ValenceLabs/core/animations/overFrames";

/** The frames a popup grows by out of its trigger, from whichever side of the trigger it opens on. */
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
  const vertical = side === "top" || side === "bottom";
  const rad = Number.parseFloat(getComputedStyle(trigger).borderTopLeftRadius) || 10;
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  const nested = trigger.closest(".dd-popup") !== null;
  const edge = side === "right" ? m.left : m.right;
  const s =
    nested && !vertical
      ? {
          l: side === "right" ? edge : edge - 12,
          r: side === "right" ? edge + 12 : edge,
          t: r.top,
          b: r.bottom,
        }
      : {
          l: vertical ? cx - r.width * 0.3 : side === "right" ? r.right : r.left,
          r: vertical ? cx + r.width * 0.3 : side === "right" ? r.right : r.left,
          t: vertical ? (side === "bottom" ? r.bottom : r.top) : cy - r.height * 0.3,
          b: vertical ? (side === "bottom" ? r.bottom : r.top) : cy + r.height * 0.3,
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
    let clip = "";
    if (side === "bottom") {
      ty = T - m.top;
      clip = `inset(0px ${m.right - R}px ${m.height - h}px ${L - m.left}px round ${rr}px)`;
    }
    if (side === "top") {
      ty = B - m.bottom;
      clip = `inset(${m.height - h}px ${m.right - R}px 0px ${L - m.left}px round ${rr}px)`;
    }
    if (side === "right") {
      tx = L - m.left;
      clip = `inset(${T - m.top}px ${m.width - w}px ${m.bottom - B}px 0px round ${rr}px)`;
    }
    if (side === "left") {
      tx = R - m.right;
      clip = `inset(${T - m.top}px 0px ${m.bottom - B}px ${m.width - w}px round ${rr}px)`;
    }
    return { offset, transform: `translate(${tx}px, ${ty}px) scale(${scale})`, clipPath: clip };
  };
  el.style.setProperty(
    "transform-origin",
    nested && !vertical
      ? `${edge - m.left}px ${cy - m.top}px`
      : `${(s.l + s.r) / 2 - m.left}px ${(s.t + s.b) / 2 - m.top}px`,
  );
  const half = (rad + cornerOf(el)) / 2;
  const mid = vertical ? frame(0.7, 0.35, half, 0.97, 0.3) : frame(0.35, 0.7, half, 0.97, 0.3);
  return [frame(0, 0, rad, 0.94, 0), mid, frame(1, 1, 0, 1, 1)];
};

export { growFrames };
