import { pageCovers } from '@ValenceLabs/core/functions/pageCovers';

/**
 * Says that something now stands over the page and answers with how to stand down, counted so
 * two dialogs open at once do not have the first to close uncover a page the second still covers.
 *
 * @returns How to say it has gone.
 */
const coverPage = (): (() => void) => {
  pageCovers.count += 1;
  pageCovers.listeners.forEach((tell) => {
    tell();
  });

  let hasGone = false;

  return () => {
    if (hasGone) {
      return;
    }

    hasGone = true;
    pageCovers.count -= 1;
    pageCovers.listeners.forEach((tell) => {
      tell();
    });
  };
};

export { coverPage };
