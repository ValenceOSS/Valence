import { foldForSearch } from '@ValenceCore/functions/foldForSearch';
import { scoreSearchMatch } from '@ValenceCore/functions/scoreSearchMatch';

type BookSearched = {
  id: string;
  title: string;
  subtitle?: string | null;
  seriesName?: string | null;
  authors?: readonly string[] | null;
  narrators?: readonly string[] | null;
  overview?: string | null;
};

const TITLE = 1;

const SUBTITLE = 0.9;

const AUTHOR = 0.85;

const SERIES = 0.75;

const NARRATOR = 0.7;

const ONLY_IN_ITS_OVERVIEW = 0.1;

/**
 * The books in a library that answer a search, best first: found by their title, subtitle, series,
 * authors or narrators — a word only half typed, or with a slip of the keyboard, still finding them
 * — or, last, by the words typed appearing just as they are in what the book is about. Books that
 * answer equally well keep the order they were given in.
 *
 * @param books - The books searched, with what each is found by.
 * @param search - What was typed.
 * @param limit - The most to answer with.
 * @returns The ids of the books that answer, best first.
 */
const booksAnsweringSearch = (
  books: readonly BookSearched[],
  search: string,
  limit: number,
): string[] => {
  const phrase = foldForSearch(search);

  return books
    .map((book, at) => ({
      id: book.id,
      at,
      score:
        scoreSearchMatch(search, [
          { text: book.title, weight: TITLE },
          { text: book.subtitle, weight: SUBTITLE },
          { text: book.seriesName, weight: SERIES },
          ...(book.authors ?? []).map((author) => ({ text: author, weight: AUTHOR })),
          ...(book.narrators ?? []).map((narrator) => ({ text: narrator, weight: NARRATOR })),
        ]) ??
        (phrase !== '' && foldForSearch(book.overview ?? '').includes(phrase)
          ? ONLY_IN_ITS_OVERVIEW
          : null),
    }))
    .flatMap((found) => (found.score === null ? [] : [{ ...found, score: found.score }]))
    .sort((first, second) => second.score - first.score || first.at - second.at)
    .slice(0, limit)
    .map((found) => found.id);
};

export type { BookSearched };

export { booksAnsweringSearch };
