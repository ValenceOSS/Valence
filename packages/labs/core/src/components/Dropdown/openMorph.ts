import { growFrames } from './growFrames';
import { bounce } from './bounce';
import { reduced } from './reduced';
import { resetContent } from './resetContent';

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

export { openMorph };
