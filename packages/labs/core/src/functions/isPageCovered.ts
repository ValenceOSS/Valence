import { pageCovers } from '@ValenceLabs/core/functions/pageCovers';

/** Whether anything stands over the page at this moment. */
const isPageCovered = (): boolean => pageCovers.count > 0;

export { isPageCovered };
