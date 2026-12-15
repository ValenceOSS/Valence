import { titleWordsOf } from '@ValenceServer/books/matching/titleWordsOf';
import type { OpenLibraryBook } from '@ValenceServer/requests/openLibrary/OpenLibraryBook';
import { AUDIBLE_BOOK_ID_PREFIX } from '@ValenceContracts/constants/AUDIBLE_BOOK_ID_PREFIX';

type NamedBook = { title: string; author: string | null };

type BookIdSources = {
  nameOnAudible: (asin: string) => Promise<NamedBook | null>;
  nameOnHardcover: (id: number) => Promise<NamedBook | null>;
  searchOpenLibrary: (query: string) => Promise<OpenLibraryBook[]>;
};

const HARDCOVER = 'hardcover:';

/**
 * Turns the name a row of books gave a book it took from Audible or Hardcover — `asin:…` or
 * `hardcover:…` — into the Open Library work it is, when somebody goes to ask for it, since a
 * request for a book is made by its Open Library id: the book's title and author are read from where
 * it came from and looked for in Open Library, taking the work of the same title. An Open Library id
 * is its own answer.
 *
 * @param sources - Where to read the book's name, and Open Library's search.
 * @returns A way to resolve a book's id, to nothing where it cannot be found.
 */
const createBookIdResolver =
  (sources: BookIdSources) =>
  async (id: string): Promise<number | null> => {
    if (/^\d+$/u.test(id)) {
      return Number(id);
    }

    const hardcoverId = id.startsWith(HARDCOVER) ? Number(id.slice(HARDCOVER.length)) : Number.NaN;
    const named = id.startsWith(AUDIBLE_BOOK_ID_PREFIX)
      ? await sources.nameOnAudible(id.slice(AUDIBLE_BOOK_ID_PREFIX.length))
      : Number.isInteger(hardcoverId) && hardcoverId > 0
        ? await sources.nameOnHardcover(hardcoverId)
        : null;

    if (named === null) {
      return null;
    }

    const wanted = titleWordsOf(named.title);
    const found = await sources.searchOpenLibrary(
      [named.title, named.author ?? ''].join(' ').trim(),
    );

    return found.find((book) => titleWordsOf(book.title) === wanted)?.openLibraryId ?? null;
  };

export type { BookIdSources, NamedBook };

export { createBookIdResolver };
