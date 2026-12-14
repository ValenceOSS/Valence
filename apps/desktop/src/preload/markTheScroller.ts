const SCROLLER = 'valenceScroller';

/**
 * Marks a Mac's page as scrolling in the body, below the window's bar, rather than in the window, so
 * nothing the page draws passes under the glass behind the bar.
 *
 * @param root - The document's root element.
 * @param platform - Which operating system the window is on.
 */
const markTheScroller = (root: HTMLElement, platform: string): void => {
  if (platform === 'darwin') {
    root.dataset[SCROLLER] = 'body';
  }
};

export { markTheScroller };
