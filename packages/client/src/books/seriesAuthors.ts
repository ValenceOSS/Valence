import type { BookSeries } from '@ValenceClient/books/gatherSeries';

/**
 * Everyone who wrote a series' books, each once, in the order its books name them.
 *
 * @param series - The series.
 * @returns Its authors.
 */
const seriesAuthors = (series: Pick<BookSeries, 'books'>): string[] => [
  ...new Set(series.books.flatMap((book) => book.authors ?? [])),
];

export { seriesAuthors };
