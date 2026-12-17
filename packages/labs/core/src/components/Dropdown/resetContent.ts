import { contentOf } from './contentOf';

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

export { resetContent };
