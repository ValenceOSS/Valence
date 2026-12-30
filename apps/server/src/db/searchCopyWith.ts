import { sql } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import { PLAIN_LETTERS } from '@ValenceCore/functions/PLAIN_LETTERS';
import { SEARCH_PUNCTUATION } from '@ValenceCore/functions/SEARCH_PUNCTUATION';

type SearchCopyWriter = {
  joined: (parts: readonly SQL[]) => SQL;
  replaced: (text: SQL, pattern: string, by: string) => SQL;
  withoutAccents: (text: SQL) => SQL;
};

/**
 * Writes the expression for the copy of some text that searches read: the same two forms as
 * `searchFormsOf` gives, one after the other, with a mark no search can hold before, between and
 * after them. Everything in it is written out rather than bound, since a generated column's
 * expression cannot have parameters.
 *
 * @param texts - The text. Where there are several they are kept apart, and a missing one is empty.
 * @param writer - How this database writes the parts that differ.
 * @returns The expression.
 */
const searchCopyWith = (
  texts: readonly SQL[],
  { joined, replaced, withoutAccents }: SearchCopyWriter,
): SQL => {
  const { ampersands, apostrophes, marks, spaces, between } = SEARCH_PUNCTUATION;
  const mark = sql.raw(`'${between}'`);
  const [only, ...others] = texts;
  const whole =
    only !== undefined && others.length === 0
      ? only
      : joined(texts.flatMap((text) => [sql`coalesce(${text}, '')`, mark]));
  const plain = PLAIN_LETTERS.reduce(
    (text, [letter, spelled]) =>
      sql`replace(${text}, ${sql.raw(`'${letter}'`)}, ${sql.raw(`'${spelled}'`)})`,
    sql`lower(${withoutAccents(
      replaced(replaced(sql`lower(${whole})`, ampersands, ' and '), apostrophes, ''),
    )})`,
  );
  const tidied = (by: string) => sql`trim(${replaced(replaced(plain, marks, by), spaces, ' ')})`;

  return joined([mark, tidied(' '), mark, tidied(''), mark]);
};

export type { SearchCopyWriter };

export { searchCopyWith };
