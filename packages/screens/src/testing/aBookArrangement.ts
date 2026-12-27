import type { BookArrangement } from '@ValenceScreens/books/BookArrangement';

/**
 * How a page of books is arranged before anybody chooses otherwise: by title, every book, no
 * filters, medium covers.
 *
 * @param changes - What to choose instead.
 * @returns The arrangement.
 */
const aBookArrangement = (changes: Partial<BookArrangement> = {}): BookArrangement => ({
  sort: 'title',
  chosen: new Set(),
  status: null,
  size: 'medium',
  ...changes,
});

export { aBookArrangement };
