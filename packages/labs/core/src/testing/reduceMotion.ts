import { vi } from 'vitest';

/** Makes the page report that the reader has asked for less motion, or not, for the rest of a test. */
const reduceMotion = (reduce = true) =>
  vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
    matches: reduce && query.includes('reduce'),
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  }));

export { reduceMotion };
