import { bounce } from "@ValenceLabs/core/animations/bounce";
import { contentOf } from "@ValenceLabs/core/animations/contentOf";
import { reduced } from "@ValenceLabs/core/animations/reduced";

/** Closes a popup back along the frames it opened by, its content fading just before it lands, or as a quick fade when motion is reduced. */
const closeWith = (el: HTMLElement, framesOf: () => Keyframe[]) => {
  el.getAnimations().forEach((a) => a.cancel());
  if (reduced())
    return el.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 120,
      easing: "ease-out",
      fill: "forwards",
    });
  const { mirrored, dur } = bounce();
  const cd = dur * 0.45;
  contentOf(el).forEach((c) =>
    c.animate([{ opacity: 0, offset: 1 }], {
      duration: cd * 0.35,
      delay: cd * 0.65,
      easing: "ease-out",
      fill: "forwards",
    }),
  );
  const frames = framesOf()
    .reverse()
    .map((k) => ({ ...k, offset: 1 - Number(k.offset) }));
  return el.animate(frames, { duration: cd, easing: mirrored, fill: "forwards" });
};

export { closeWith };
