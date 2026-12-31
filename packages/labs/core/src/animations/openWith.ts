import { bounce } from "@ValenceLabs/core/animations/bounce";
import { reduced } from "@ValenceLabs/core/animations/reduced";
import { resetContent } from "@ValenceLabs/core/animations/resetContent";

/** Opens a popup along the frames given, on the house bounce, or as a quick fade when motion is reduced. */
const openWith = (el: HTMLElement, framesOf: () => Keyframe[]) => {
  el.getAnimations().forEach((a) => a.cancel());
  resetContent(el);
  if (reduced()) {
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: "ease-out" });
    return;
  }
  const { ease, dur } = bounce();
  el.animate(framesOf(), { duration: dur * 0.66, easing: ease });
};

export { openWith };
