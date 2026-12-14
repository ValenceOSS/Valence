const ROUND_PX = 16;

/**
 * How one of the two cards is shaped, whole or split from the other: its corners along the seam are
 * square and its border there is gone while the two are still one card, and both come back once
 * they part.
 *
 * @param isFirst - Whether it is the left card, or the top one on a narrow screen.
 * @param isWide - Whether the cards sit side by side rather than one above the other.
 * @param isSplit - Whether the two have parted.
 * @returns The card's corner radii and border widths, in pixels.
 */
const shapeOf = (isFirst: boolean, isWide: boolean, isSplit: boolean) => {
  const seam = isSplit ? ROUND_PX : 0;
  const edge = isSplit ? 1 : 0;
  const top = isWide || isFirst ? ROUND_PX : seam;
  const bottom = isWide || !isFirst ? ROUND_PX : seam;
  const left = !isWide || isFirst ? ROUND_PX : seam;
  const right = !isWide || !isFirst ? ROUND_PX : seam;

  return {
    borderTopLeftRadius: Math.min(top, left),
    borderTopRightRadius: Math.min(top, right),
    borderBottomLeftRadius: Math.min(bottom, left),
    borderBottomRightRadius: Math.min(bottom, right),
    borderTopWidth: !isWide && !isFirst ? edge : 1,
    borderBottomWidth: !isWide && isFirst ? edge : 1,
    borderLeftWidth: isWide && !isFirst ? edge : 1,
    borderRightWidth: isWide && isFirst ? edge : 1,
  };
};

export { shapeOf };
