import { pageCovers } from '@ValenceLabs/core/functions/pageCovers';

/**
 * Asks to be told whenever the page becomes covered or uncovered.
 *
 * @param tell - Told that it changed, without being told what to.
 * @returns How to stop being told.
 */
const watchPageCover = (tell: () => void): (() => void) => {
  pageCovers.listeners.add(tell);

  return () => {
    pageCovers.listeners.delete(tell);
  };
};

export { watchPageCover };
