/**
 * The nearest ancestor of an element that scrolls up and down, or the page's own scroller where
 * none of them does.
 *
 * @param element - Where to start looking from.
 * @returns What scrolls it.
 */
const scrollingParent = (element: Element): Element => {
  let parent = element.parentElement;

  while (parent !== null) {
    const { overflowY } = getComputedStyle(parent);

    if (
      (overflowY === 'auto' || overflowY === 'scroll') &&
      parent.scrollHeight > parent.clientHeight
    ) {
      return parent;
    }

    parent = parent.parentElement;
  }

  return document.documentElement;
};

export { scrollingParent };
