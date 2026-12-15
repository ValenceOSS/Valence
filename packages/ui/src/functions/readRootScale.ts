/**
 * Reads how much larger than sixteen pixels the page's root text is drawn, so a size set in pixels can grow with a page that scales its text up on a large screen.
 *
 * @returns The root text size over sixteen pixels, or one where there is no page to measure.
 */
const readRootScale = (): number => {
  if (typeof document === 'undefined') {
    return 1;
  }

  const size = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);

  return Number.isFinite(size) && size > 0 ? size / 16 : 1;
};

export { readRootScale };
