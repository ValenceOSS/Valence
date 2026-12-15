import type { Book } from '@ValenceContracts/schemas/Book';
import { seriesIn } from '@ValenceClient/books/seriesIn';
import { seriesKeyOf } from '@ValenceClient/books/seriesKeyOf';

type BookSeries = { name: string; books: Book[] };

type OnTheShelf = { kind: 'book'; book: Book } | { kind: 'series'; series: BookSeries };

/**
 * What a shelf shows: its books, with those that are one series gathered into a single place on
 * it, where its first book would have been. A series the shelf holds only one book of is left as
 * that book, since a series of one is no more than the book.
 *
 * @param books - The shelf's books, in the order it shows them.
 * @returns What it shows, in that order.
 */
const gatherSeries = (books: readonly Book[]): OnTheShelf[] => {
  const together = new Map(
    seriesIn(books).map((series) => [seriesKeyOf(series.name), series] as const),
  );
  const shown = new Set<string>();

  return books.flatMap((book): OnTheShelf[] => {
    const key = seriesKeyOf(book.series?.name);
    const series = key === null ? undefined : together.get(key);

    if (key === null || series === undefined || series.books.length < 2) {
      return [{ kind: 'book', book }];
    }

    if (shown.has(key)) {
      return [];
    }

    shown.add(key);

    return [{ kind: 'series', series }];
  });
};

export type { BookSeries, OnTheShelf };

export { gatherSeries };
