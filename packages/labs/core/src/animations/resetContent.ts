import { contentOf } from "@ValenceLabs/core/animations/contentOf";

/** Restarts the entrance of a popup's items and stops anything else they were doing. */
const resetContent = (el: HTMLElement) => {
  contentOf(el).forEach((c) =>
    c.getAnimations().forEach((a) => {
      if ("animationName" in a) {
        a.currentTime = 0;
        a.play();
      } else a.cancel();
    }),
  );
};

export { resetContent };
