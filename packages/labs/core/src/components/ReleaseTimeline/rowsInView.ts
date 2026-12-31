import { TIMELINE_SIZES } from "@ValenceLabs/core/components/ReleaseTimeline/TIMELINE_SIZES";

/**
 * Which of a timeline's rows to draw: those in view and a few either side.
 *
 * @param top - How far down the timeline is scrolled, in pixels.
 * @param height - How tall its view is, in pixels.
 * @param count - How many rows there are.
 * @returns The first row to draw, and the one after the last.
 */
const rowsInView = (
  top: number,
  height: number,
  count: number,
): { first: number; last: number } => ({
  first: Math.max(Math.floor(top / TIMELINE_SIZES.row) - TIMELINE_SIZES.rowsBeyond, 0),
  last: Math.min(Math.ceil((top + height) / TIMELINE_SIZES.row) + TIMELINE_SIZES.rowsBeyond, count),
});

export { rowsInView };
