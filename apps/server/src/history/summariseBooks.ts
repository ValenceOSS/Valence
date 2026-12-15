import type { BookListening, BookReading } from '@ValenceContracts/schemas/Book';
import type { BooksSummary } from '@ValenceContracts/schemas/HistorySummary';

/**
 * Sums up a profile's books and audiobooks: the books it finished and is still part way through,
 * the audiobooks it finished, and how long it listened.
 * Reading and listening are kept as where somebody is in each book rather than as every sitting,
 * so a range counts the books last opened within it, and the time listened is how far into each
 * of them somebody has got.
 *
 * @param readings - Where the profile is in each book it has opened.
 * @param listenings - Where the profile is in each audiobook it has played.
 * @param since - The earliest moment counted, or null for all time.
 * @returns The summary.
 */
const summariseBooks = (
  readings: readonly BookReading[],
  listenings: readonly BookListening[],
  since: Date | null,
): BooksSummary => {
  const isInRange = (one: { updatedAt: string }) =>
    since === null || Date.parse(one.updatedAt) >= since.getTime();
  const read = readings.filter(isInRange);
  const heard = listenings.filter(isInRange);

  return {
    booksFinished: read.filter((one) => one.isFinished).length,
    booksStarted: read.filter((one) => !one.isFinished).length,
    audiobooksFinished: heard.filter((one) => one.isFinished).length,
    secondsListened: Math.round(
      heard.reduce(
        (all, one) => all + (one.isFinished ? one.durationSeconds : one.heardSeconds),
        0,
      ),
    ),
  };
};

export { summariseBooks };
