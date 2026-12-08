/**
 * Whether a query is still on its first try at an answer it does not have yet, which is as long as
 * a screen held over a page should wait for it: once a try has failed, the page is shown and the
 * query goes on trying behind it, rather than the screen staying up through every retry.
 *
 * @param query - The query, as a hook reads it.
 * @returns Whether it is worth waiting for still.
 */
const isOnItsFirstTry = (query: { isLoading: boolean; failureCount: number }): boolean =>
  query.isLoading && query.failureCount === 0;

export { isOnItsFirstTry };
