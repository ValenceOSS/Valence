import { cornerOf } from "@ValenceLabs/core/animations/cornerOf";
import { reduced } from "@ValenceLabs/core/animations/reduced";
import { resetContent } from "@ValenceLabs/core/animations/resetContent";
import { recent } from "@ValenceLabs/core/animations/recent";

/** Opens a submenu, taking over the place of a sibling that was just open so the change reads as one menu reshaping. */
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
    live.el.style.setProperty("visibility", "hidden");
    live.el.getAnimations().forEach((a) => a.finish());
    recent.delete(parent);
  }
  if (reduced()) {
    el.animate([{ opacity: 0, offset: 0 }], { duration: 120, easing: "ease-out" });
    return;
  }
  const m = el.getBoundingClientRect();
  if (!live) {
    const toRight = m.left >= trigger.getBoundingClientRect().left;
    el.animate([{ opacity: 0, transform: `translateX(${toRight ? -6 : 6}px)`, offset: 0 }], {
      duration: 160,
      easing: "cubic-bezier(.23,1,.32,1)",
    });
    return;
  }
  const from = live.rect;
  const sx = Math.max(1, from.width / m.width);
  const sy = Math.max(1, from.height / m.height);
  const cw = Math.max(0, m.width - from.width);
  const ch = Math.max(0, m.height - from.height);
  el.style.setProperty("transform-origin", "0 0");
  el.animate(
    [
      {
        offset: 0,
        transform: `translate(${from.left - m.left}px, ${from.top - m.top}px) scale(${sx}, ${sy})`,
        clipPath: `inset(0px ${cw}px ${ch}px 0px round ${cornerOf(el)}px)`,
      },
      { offset: 1, transform: "none", clipPath: "inset(0px 0px 0px 0px round 0px)" },
    ],
    { duration: 220, easing: "cubic-bezier(.23,1,.32,1)" },
  );
};

export { subOpen };
