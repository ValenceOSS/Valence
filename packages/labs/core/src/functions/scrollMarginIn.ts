import { thePageScroller } from '@ValenceLabs/core/functions/thePageScroller';

/**
 * How far down what scrolls it a grid begins, which is how far the first row sits from the top of
 * the scroll: the page's top for the window, the panel's top for a panel.
 *
 * @param lane - The grid's own element.
 * @param scroller - The panel that scrolls it, or null for the page.
 * @returns The distance, in pixels.
 */
const scrollMarginIn = (lane: HTMLElement, scroller: HTMLElement | null): number => {
  const panel = scroller ?? thePageScroller();

  return panel === null
    ? lane.getBoundingClientRect().top + window.scrollY
    : lane.getBoundingClientRect().top - panel.getBoundingClientRect().top + panel.scrollTop;
};

export { scrollMarginIn };
