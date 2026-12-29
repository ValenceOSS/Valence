type Box = { left: number; top: number; right: number; bottom: number };

/**
 * Whether two boxes on the screen overlap at all.
 *
 * @param one - One box.
 * @param other - The other.
 * @returns Whether they share any area.
 */
const boxesMeet = (one: Box, other: Box): boolean =>
  one.left < other.right &&
  other.left < one.right &&
  one.top < other.bottom &&
  other.top < one.bottom;

export { boxesMeet };
