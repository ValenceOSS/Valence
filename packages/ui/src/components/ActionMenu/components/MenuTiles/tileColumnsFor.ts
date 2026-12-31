const MOST_IN_VIEW = 4;

/**
 * How many of a menu's tiles are in view at once: all of them up to four, and four beyond that,
 * the rest reached by scrolling the row sideways.
 *
 * @param count - How many tiles there are.
 * @returns How many are in view.
 */
const tileColumnsFor = (count: number): number => Math.min(Math.max(count, 1), MOST_IN_VIEW);

export { tileColumnsFor };
