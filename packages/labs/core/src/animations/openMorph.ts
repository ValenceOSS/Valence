import { growFrames } from './growFrames';
import { openWith } from './openWith';

/** Grows a popup out of the trigger that opened it. */
const openMorph = (el: HTMLElement, trigger: HTMLElement) =>
  openWith(el, () => growFrames(el, trigger));

export { openMorph };
