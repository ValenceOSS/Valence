import { audibleBookIdOf } from '@ValenceContracts/functions/audibleBookIdOf';
import { foldForSearch } from '@ValenceCore/functions/foldForSearch';
import { rankBySearchScore } from '@ValenceCore/functions/rankBySearchScore';
import { titleWordsOf } from '@ValenceServer/books/matching/titleWordsOf';
import { bookAsTitle } from '@ValenceServer/requests/catalogue/discoverShelves';
import type { SearchField } from '@ValenceCore/functions/scoreSearchMatch';
import type { AudiobookFound } from '@ValenceServer/books/matching/AudiobookFound';
import type { OpenLibraryBook } from '@ValenceServer/requests/openLibrary/OpenLibraryBook';
import type { UnstoodTitle } from '@ValenceServer/requests/catalogue/UnstoodTitle';

type Candidate = { title: UnstoodTitle; fields: SearchField[] };

const TITLE = 1;

const SUBTITLE = 0.9;

const AUTHOR = 0.85;

const SERIES = 0.75;

const NARRATOR = 0.7;

/**
 * The key one book goes by wherever it was found: the words of its title and its author's surname,
 * so Audible's "Project Hail Mary: A Novel" by Andy Weir and Open Library's "Project Hail Mary" by
 * Andy Weir are the same book.
 *
 * @param title - The book's title.
 * @param author - Who wrote it, where known.
 * @returns The key.
 */
const sameBookKey = (title: string, author: string | null): string =>
  `${titleWordsOf(title)}/${
    foldForSearch(author ?? '')
      .split(' ')
      .at(-1) ?? ''
  }`;

/**
 * One recording Audible sells, as a book to ask for by its Audible id, with everything it can be
 * found by.
 *
 * @param found - The recording.
 * @returns It as a title, with its names.
 */
const audibleCandidate = (found: AudiobookFound & { asin: string }): Candidate => ({
  title: {
    kind: 'book',
    id: audibleBookIdOf(found.asin),
    title: found.title,
    subtitle: found.authors[0] ?? null,
    year: found.year,
    overview: found.overview,
    posterUrl: found.coverUrl,
  },
  fields: [
    { text: found.title, weight: TITLE },
    { text: found.subtitle, weight: SUBTITLE },
    { text: found.series?.name, weight: SERIES },
    ...found.authors.map((author) => ({ text: author, weight: AUTHOR })),
    ...found.narrators.map((narrator) => ({ text: narrator, weight: NARRATOR })),
  ],
});

/**
 * One work Open Library knows, as a book to ask for by its Open Library number.
 *
 * @param book - The work.
 * @returns It as a title, with its names.
 */
const openLibraryCandidate = (book: OpenLibraryBook): Candidate => ({
  title: bookAsTitle(book),
  fields: [
    { text: book.title, weight: TITLE },
    { text: book.author, weight: AUTHOR },
  ],
});

/**
 * The books a search finds to ask for, from Audible and Open Library together: each audiobook
 * Audible sells unabridged — asked for by its Audible id, so the recording found is the one fetched —
 * and each work Open Library knows that Audible does not sell, one of each book, the closest answers
 * to what was typed first. A book is found by its title, a word of it only half typed or with a slip
 * of the keyboard, its series, who wrote it, or who reads it.
 *
 * @param search - What was typed.
 * @param openLibrary - What Open Library found.
 * @param audible - What Audible found.
 * @returns The books, best answers first.
 */
const booksToAsk = (
  search: string,
  openLibrary: readonly OpenLibraryBook[],
  audible: readonly AudiobookFound[],
): UnstoodTitle[] => {
  const seen = new Set<string>();
  const candidates = [
    ...audible.flatMap((found) =>
      found.asin === null || found.isAbridged
        ? []
        : [audibleCandidate({ ...found, asin: found.asin })],
    ),
    ...openLibrary.map(openLibraryCandidate),
  ].filter((candidate) => {
    const key = sameBookKey(candidate.title.title, candidate.title.subtitle);

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);

    return true;
  });

  return rankBySearchScore(candidates, search, (candidate) => candidate.fields).map(
    (candidate) => candidate.title,
  );
};

export { booksToAsk };
