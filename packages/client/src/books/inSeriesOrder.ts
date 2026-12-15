import type { Book } from '@ValenceContracts/schemas/Book';

const IN_ORDER = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

/**
 * Puts a series' books in the order they are read: by their place in it, then the year they came
 * out, then their titles, a book with no place coming after those with one.
 *
 * @param books - The series' books.
 * @returns Them, in order.
 */
const inSeriesOrder = (books: readonly Book[]): Book[] =>
  [...books].sort(
    (one, other) =>
      (one.series?.position ?? Number.POSITIVE_INFINITY) -
        (other.series?.position ?? Number.POSITIVE_INFINITY) ||
      (one.year ?? 0) - (other.year ?? 0) ||
      IN_ORDER.compare(one.title, other.title),
  );

export { inSeriesOrder };
