import type { ScreenTimeDay } from '@ValenceContracts/schemas/ScreenTime';

/**
 * A day nothing was played on, as one with no row of its own reads.
 *
 * @param day - The day, written as a date.
 * @returns The day, every count at nought.
 */
const emptyDay = (day: string): ScreenTimeDay => ({
  day,
  videoSeconds: 0,
  musicSeconds: 0,
  booksSeconds: 0,
  readingSeconds: 0,
  extraSeconds: 0,
});

export { emptyDay };
