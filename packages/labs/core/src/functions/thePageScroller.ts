/**
 * What scrolls the page: the body, where the page has been marked as scrolling there, as a Mac's
 * desktop window does to keep the page below its bar, or nothing where the window scrolls it, as it
 * does while a page is drawn ahead of time on a server, with no document.
 *
 * @returns The body, or null for the window.
 */
const thePageScroller = (): HTMLElement | null =>
  typeof document !== 'undefined' && document.documentElement.dataset['valenceScroller'] === 'body'
    ? document.body
    : null;

export { thePageScroller };
