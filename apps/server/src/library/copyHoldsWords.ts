import { and, like, or } from 'drizzle-orm';
import type { Column, SQL } from 'drizzle-orm';
import { isWrittenWithoutSpaces } from '@ValenceCore/functions/isWrittenWithoutSpaces';
import { SEARCH_PUNCTUATION } from '@ValenceCore/functions/SEARCH_PUNCTUATION';
import { searchFormsOf } from '@ValenceCore/functions/searchFormsOf';
import { likeLiterally } from '@ValenceDatabase/likeLiterally';

const EDGES = [' ', SEARCH_PUNCTUATION.between];

/**
 * The condition that some text holds what was typed as words of its own, as `holdsWords` tells it,
 * read from the copy the database keeps of the text for searching. The letters are looked for anywhere
 * first, since most copies do not hold them and each look at a long one has to unpack it again.
 *
 * @param copy - The copy.
 * @param search - What was typed, which has to be more than punctuation.
 * @param ending - Whether the last word has to be whole, or may go on, as one still being typed does.
 * @returns The condition.
 */
const copyHoldsWords = (
  copy: Column | SQL,
  search: string,
  ending: 'whole' | 'started',
): SQL | undefined => {
  const { parted, joined } = searchFormsOf(search);
  const afters = ending === 'whole' ? EDGES : [''];

  return or(
    ...[...new Set([parted, joined])].map((form) => {
      const written = likeLiterally(form);
      const anywhere = like(copy, `%${written}%`);

      return isWrittenWithoutSpaces(form)
        ? anywhere
        : and(
            anywhere,
            or(
              ...EDGES.flatMap((before) =>
                afters.map((after) => like(copy, `%${before}${written}${after}%`)),
              ),
            ),
          );
    }),
  );
};

export { copyHoldsWords };
