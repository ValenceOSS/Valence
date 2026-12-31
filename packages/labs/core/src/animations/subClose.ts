import { reduced } from "@ValenceLabs/core/animations/reduced";
import { contentOf } from "@ValenceLabs/core/animations/contentOf";
import { recent } from "@ValenceLabs/core/animations/recent";

/** Closes a submenu, remembering where it was for a moment so a sibling opening next can grow out of it. */
const subClose = (el: HTMLElement, parent: string) => {
  if (el.style.visibility !== "hidden")
    recent.set(parent, { el, rect: el.getBoundingClientRect(), at: performance.now() });
  el.getAnimations().forEach((a) => a.cancel());
  if (reduced())
    return el.animate([{ opacity: 0, offset: 1 }], {
      duration: 100,
      easing: "ease-out",
      fill: "forwards",
    });
  contentOf(el).forEach((c) =>
    c.animate([{ opacity: 0, offset: 1 }], { duration: 90, easing: "ease-out", fill: "forwards" }),
  );
  return el.animate(
    [
      { opacity: 1, offset: 0.7 },
      { opacity: 0, offset: 1 },
    ],
    { duration: 240, easing: "ease-out", fill: "forwards" },
  );
};

export { subClose };
