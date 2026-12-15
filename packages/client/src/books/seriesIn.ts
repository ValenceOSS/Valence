import type { Book } from '@ValenceContracts/schemas/Book';
import type { BookSeries } from '@ValenceClient/books/gatherSeries';
import { inSeriesOrder } from '@ValenceClient/books/inSeriesOrder';
import { seriesKeyOf } from '@ValenceClient/books/seriesKeyOf';

/**
 * Every series the books given are part of, a series of one included, each holding its books in
 * the order they are read and named as its first book given names it. Books in no series are left
 * out, and the series come in the order their first books do.
 *
 * @param books - The books.
 * @returns Their series.
 */
const seriesIn = (books: readonly Book[]): BookSeries[] => {
  const together = new Map<string, Book[]>();

  for (const book of books) {
    const key = seriesKeyOf(book.series?.name);

    if (key !== null) {
      together.set(key, [...(together.get(key) ?? []), book]);
    }
  }

  return [...together.values()].map((series) => ({
    name: series[0]?.series?.name ?? '',
    books: inSeriesOrder(series),
  }));
};

export { seriesIn };
