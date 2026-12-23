import { pageCovers } from '@ValenceLabs/core/functions/pageCovers';

/** Forgets everything standing over the page, for a test that would otherwise inherit the last one. */
const forgetPageCovers = (): void => {
  pageCovers.count = 0;
  pageCovers.listeners.forEach((tell) => {
    tell();
  });
};

export { forgetPageCovers };
