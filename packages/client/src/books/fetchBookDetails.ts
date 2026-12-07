import { BookAboutSchema } from '@ValenceContracts/schemas/BookAbout';
import { readFromServer } from '@ValenceClient/query/readFromServer';
import type { BookAbout } from '@ValenceContracts/schemas/BookAbout';

type BookDetailsAsk =
  | { bookId: string }
  | { title: string; author: string | null; isHeard: boolean };

/**
 * Reads what is known of a book — its author, rating and the books like it — from Audible or
 * Hardcover, and Open Library only where neither has it: a book in the library by its id, so the
 * recording it was matched to is used, or any other by its title and author, and whether it is one
 * to listen to.
 *
 * @param ask - The book.
 * @returns What is known, each book in its rows saying where it stands, or nothing.
 */
const fetchBookDetails = (ask: BookDetailsAsk): Promise<BookAbout | null> =>
  readFromServer(
    `/api/book-details?${new URLSearchParams(
      'bookId' in ask
        ? { bookId: ask.bookId }
        : {
            title: ask.title,
            ...(ask.author === null ? {} : { author: ask.author }),
            heard: ask.isHeard ? 'true' : 'false',
          },
    ).toString()}`,
    BookAboutSchema.nullable(),
  );

export type { BookDetailsAsk };

export { fetchBookDetails };
