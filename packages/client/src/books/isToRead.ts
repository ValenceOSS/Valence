import type { Book } from '@ValenceContracts/schemas/Book';

/**
 * Whether a book can be read: one of words or pictures, or an audiobook with a written edition
 * beside it.
 *
 * @param book - The book.
 * @returns Whether there is something of it to read.
 */
const isToRead = (book: Pick<Book, 'layout' | 'hasText'>): boolean =>
  book.layout !== 'audio' || book.hasText === true;

export { isToRead };
