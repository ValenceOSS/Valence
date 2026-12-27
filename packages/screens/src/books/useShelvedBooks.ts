import { useMemo } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { bookQueries } from '@ValenceClient/query/bookQueries';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { librariesChosen } from '@ValenceClient/library/librariesChosen';
import { isToHear } from '@ValenceClient/books/isToHear';
import { isToRead } from '@ValenceClient/books/isToRead';
import { isBookKind } from '@ValenceContracts/functions/isBookKind';
import type { Book } from '@ValenceContracts/schemas/Book';
import type { Library } from '@ValenceContracts/schemas/Library';

type ShelvedBooks = {
  isKnown: boolean;
  shelves: readonly Library[];
  books: readonly Book[];
  filled: readonly Library[];
  isCounting: boolean;
};

/**
 * Every shelf's books, and whether any shelf is still being read.
 *
 * @param shelves - What was asked of each shelf.
 * @returns The books on each shelf, and whether any are still to come.
 */
const gathered = (shelves: readonly { data?: Book[] | undefined; isError: boolean }[]) => ({
  lists: shelves.map((shelf) => shelf.data ?? []),
  isCounting: shelves.some((shelf) => shelf.data === undefined && !shelf.isError),
});

/**
 * The libraries of books a page shows, one shelf each, and every book on them there is to read or
 * to hear; given one library to keep to, that shelf alone, where it is a library of books.
 *
 * @param libraryId - One library to keep to, or null for every one.
 * @param keeps - Whether the books to read or the books to hear are wanted.
 * @returns Whether the libraries are known yet, the shelves, their books, the shelves with any of
 *   those books on them, and whether any shelf is still being read.
 */
const useShelvedBooks = (libraryId: string | null, keeps: 'read' | 'heard'): ShelvedBooks => {
  const asked = useQuery(libraryQueries.all());
  const shelves = useMemo(
    () =>
      librariesChosen(
        (asked.data ?? []).filter((library) => isBookKind(library.kind)),
        libraryId,
      ),
    [asked.data, libraryId],
  );
  const onEachShelf = useQueries({
    queries: shelves.map((library) => bookQueries.inLibrary(library.id)),
    combine: gathered,
  });
  const kept = useMemo(
    () => onEachShelf.lists.map((list) => list.filter(keeps === 'heard' ? isToHear : isToRead)),
    [onEachShelf.lists, keeps],
  );
  const books = useMemo(() => kept.flat(), [kept]);
  const filled = useMemo(
    () => shelves.filter((_, at) => (kept[at]?.length ?? 0) > 0),
    [shelves, kept],
  );

  return {
    isKnown: asked.data !== undefined,
    shelves,
    books,
    filled,
    isCounting: onEachShelf.isCounting,
  };
};

export type { ShelvedBooks };

export { useShelvedBooks };
