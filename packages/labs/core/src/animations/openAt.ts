import { openWith } from './openWith';
import { pointFrames } from './pointFrames';

/** Grows a popup out of the point it was asked for at, such as where a context menu was opened. */
const openAt = (el: HTMLElement, x: number, y: number) => openWith(el, () => pointFrames(el, x, y));

export { openAt };
