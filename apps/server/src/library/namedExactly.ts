import { like, or, sql } from 'drizzle-orm';
import type { Column, SQL } from 'drizzle-orm';
import { SEARCH_PUNCTUATION } from '@ValenceCore/functions/SEARCH_PUNCTUATION';
import { searchFormsOf } from '@ValenceCore/functions/searchFormsOf';
import { likeLiterally } from '@ValenceDatabase/likeLiterally';

type Named = { copy: Column | SQL; shown: Column | SQL };

/**
 * The condition that a name is the whole of what was typed, whatever the case, accents or punctuation
 * of either, for putting it ahead of the names that only hold it. Where nothing but punctuation was
 * typed, the name has to be exactly that.
 *
 * @param search - What was typed.
 * @param named - The copy the database keeps of the name for searching, and the name itself.
 * @returns The condition.
 */
const namedExactly = (search: string, { copy, shown }: Named): SQL | undefined => {
  const typed = searchFormsOf(search);
  const { between } = SEARCH_PUNCTUATION;

  return typed.joined === ''
    ? sql`${shown} = ${search.trim()}`
    : or(
        ...[...new Set([typed.parted, typed.joined])].map((form) =>
          like(copy, `%${between}${likeLiterally(form)}${between}%`),
        ),
      );
};

export { namedExactly };
