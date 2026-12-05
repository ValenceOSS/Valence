import type { Book } from '@ValenceContracts/schemas/Book';

/**
 * Whether a book can be listened to: an audiobook, or a book with a recording among its editions.
 *
 * @param book - The book.
 * @returns Whether there is something of it to hear.
 */
const isToHear = (book: Pick<Book, 'layout' | 'hasAudio'>): boolean =>
  book.layout === 'audio' || book.hasAudio === true;

export { isToHear };
