import { vi } from 'vitest';

/** Gives an element a place on the page, since jsdom lays nothing out. */
const placeAt = (el: Element, left: number, top: number, width: number, height: number) =>
  vi.spyOn(el, 'getBoundingClientRect').mockReturnValue(new DOMRect(left, top, width, height));

export { placeAt };
