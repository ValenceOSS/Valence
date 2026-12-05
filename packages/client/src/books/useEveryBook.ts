import { useQueries, useQuery } from '@tanstack/react-query';
import { isBookKind } from '@ValenceContracts/functions/isBookKind';
import { bookQueries } from '@ValenceClient/query/bookQueries';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import type { Book } from '@ValenceContracts/schemas/Book';

/**
 * Every book in every library that holds books, read library by library, whether to read or to hear.
 *
 * @returns The books, and whether any library is still being read.
 */
const useEveryBook = (): { books: Book[]; isPending: boolean } => {
  const libraries = useQuery(libraryQueries.all());

  return useQueries({
    queries: (libraries.data ?? [])
      .filter((one) => isBookKind(one.kind) && one.itemCount > 0)
      .map((one) => bookQueries.inLibrary(one.id)),
    combine: (asked) => ({
      books: asked.flatMap((one) => one.data ?? []),
      isPending: libraries.isPending || asked.some((one) => one.isPending),
    }),
  });
};

export { useEveryBook };
