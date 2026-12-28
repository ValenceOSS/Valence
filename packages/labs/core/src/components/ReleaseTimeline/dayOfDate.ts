/**
 * The day a date falls on where the reader is, written as YYYY-MM-DD.
 *
 * @param date - The date.
 * @returns Its day.
 */
const dayOfDate = (date: Date): string =>
  [
    date.getFullYear().toString().padStart(4, '0'),
    (date.getMonth() + 1).toString().padStart(2, '0'),
    date.getDate().toString().padStart(2, '0'),
  ].join('-');

export { dayOfDate };
