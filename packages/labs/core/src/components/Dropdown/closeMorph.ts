import { growFrames } from './growFrames';
import { bounce } from './bounce';
import { reduced } from './reduced';
import { contentOf } from './contentOf';

const closeMorph = (el: HTMLElement, trigger: HTMLElement) => {
  el.getAnimations().forEach((a) => a.cancel());
  if (reduced())
    return el.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 120,
      easing: 'ease-out',
      fill: 'forwards',
    });
  const { mirrored, dur } = bounce();
  const cd = dur * 0.45;
  contentOf(el).forEach((c) =>
    c.animate([{ opacity: 0, offset: 1 }], {
      duration: cd * 0.35,
      delay: cd * 0.65,
      easing: 'ease-out',
      fill: 'forwards',
    }),
  );
  const frames = growFrames(el, trigger)
    .reverse()
    .map((k) => ({ ...k, offset: 1 - Number(k.offset) }));
  return el.animate(frames, { duration: cd, easing: mirrored, fill: 'forwards' });
};

export { closeMorph };
