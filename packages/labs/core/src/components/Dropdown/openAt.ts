import { bounce } from './bounce';
import { reduced } from './reduced';
import { resetContent } from './resetContent';
import { pointFrames } from './pointFrames';

const openAt = (el: HTMLElement, x: number, y: number) => {
  el.getAnimations().forEach((a) => a.cancel());
  resetContent(el);
  if (reduced()) {
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: 'ease-out' });
    return;
  }
  const { ease, dur } = bounce();
  el.animate(pointFrames(el, x, y), { duration: dur * 0.66, easing: ease });
};

export { openAt };
