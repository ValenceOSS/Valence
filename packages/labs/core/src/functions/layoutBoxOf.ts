/**
 * Where an element is laid out on the screen, leaving out any transform it or what holds it is
 * drawn with — the slide or scale a page arrives with — so it answers where the element will rest
 * rather than where it happens to be partway through arriving.
 *
 * A body fixed in place, as a Mac's window has below its bar, reports no offset of its own, so where
 * it stands is read from the box it is drawn in.
 *
 * @param element - The element.
 * @returns Its edges, in pixels from the top left of the window.
 */
const layoutBoxOf = (
  element: HTMLElement,
): { top: number; left: number; width: number; height: number } => {
  let top = 0;
  let left = 0;

  for (let at: Element | null = element; at instanceof HTMLElement; at = at.offsetParent) {
    top += at.offsetTop - (at === element ? 0 : at.scrollTop);
    left += at.offsetLeft - (at === element ? 0 : at.scrollLeft);
  }

  const { body } = document;
  const stands =
    body.contains(element) && getComputedStyle(body).position === "fixed"
      ? body.getBoundingClientRect()
      : { top: 0, left: 0 };

  return {
    top: top + stands.top - window.scrollY,
    left: left + stands.left - window.scrollX,
    width: element.offsetWidth,
    height: element.offsetHeight,
  };
};

export { layoutBoxOf };
