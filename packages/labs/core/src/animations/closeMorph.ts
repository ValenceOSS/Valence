import { closeWith } from './closeWith';
import { growFrames } from './growFrames';

/** Shrinks a popup back into the trigger that opened it. */
const closeMorph = (el: HTMLElement, trigger: HTMLElement) =>
  closeWith(el, () => growFrames(el, trigger));

export { closeMorph };
