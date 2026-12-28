import { sql } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import { SEARCH_PUNCTUATION } from '@ValenceCore/functions/SEARCH_PUNCTUATION';
import { searchCopyWith } from '@ValenceServer/db/searchCopyWith';

/**
 * Writes some text as a piece of SQL holding it.
 *
 * @param text - The text.
 * @returns The literal.
 */
const written = (text: string): SQL => sql.raw(`'${text.replaceAll("'", "''")}'`);

/**
 * Replaces everything a regular expression matches.
 *
 * @param text - The text.
 * @param pattern - The regular expression.
 * @param by - What goes in place of each match.
 * @returns The expression.
 */
const replaced = (text: SQL, pattern: string, by: string): SQL =>
  sql`regexp_replace(${text}, ${written(pattern)}, ${written(by)}, 'g')`;

/**
 * The expression for the copy of some text that searches read, as Postgres works it out.
 *
 * @param texts - The text, or several kept apart.
 * @returns The expression.
 */
const searchCopyOf = (...texts: SQL[]): SQL =>
  searchCopyWith(texts, {
    joined: (parts) => sql`(${sql.join([...parts], sql` || `)})`,
    replaced,
    withoutAccents: (text) =>
      sql`normalize(${replaced(sql`normalize(${text}, NFKD)`, SEARCH_PUNCTUATION.accents, '')}, NFKC)`,
  });

export { searchCopyOf };
