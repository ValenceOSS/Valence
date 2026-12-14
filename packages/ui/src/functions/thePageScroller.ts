/**
 * What scrolls the page: the body, where the page has been marked as scrolling there, as a Mac's
 * desktop window does to keep the page below its bar, or nothing where the window scrolls it.
 *
 * @returns The body, or null for the window.
 */
const thePageScroller = (): HTMLElement | null =>
  document.documentElement.dataset['valenceScroller'] === 'body' ? document.body : null;

export { thePageScroller };
