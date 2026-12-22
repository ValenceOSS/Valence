/**
 * A day written as YYYY-MM-DD, as the date at the start of it where the reader is.
 *
 * @param day - The day, as YYYY-MM-DD.
 * @returns Midnight that day, in the reader's time.
 */
const dateOfDay = (day: string): Date => {
  const [year = 1970, month = 1, date = 1] = day.split('-').map(Number);

  return new Date(year, month - 1, date);
};

export { dateOfDay };
