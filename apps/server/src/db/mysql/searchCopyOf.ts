import { sql } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import { searchCopyWith } from '@ValenceServer/db/searchCopyWith';

/**
 * Has some text compared by the collation the copies are kept in, whatever the database's own.
 *
 * @param text - The text.
 * @returns The expression.
 */
const readPastAccents = (text: SQL): SQL => sql`(${text} collate utf8mb4_unicode_520_ci)`;

/**
 * Writes some text as a piece of SQL holding it, its backslashes doubled as MySQL reads them.
 *
 * @param text - The text.
 * @returns The literal.
 */
const written = (text: string): SQL =>
  sql.raw(`'${text.replaceAll('\\', '\\\\').replaceAll("'", "''")}'`);

/**
 * The expression for the copy of some text that searches read, as MySQL and MariaDB work it out. It
 * keeps its accents, which the collation of the column holding it reads past.
 *
 * @param texts - The text, or several kept apart.
 * @returns The expression.
 */
const searchCopyOf = (...texts: SQL[]): SQL =>
  searchCopyWith(texts.map(readPastAccents), {
    joined: (parts) => sql`concat(${sql.join([...parts], sql`, `)})`,
    replaced: (text, pattern, by) =>
      sql`regexp_replace(${text}, ${written(pattern)}, ${written(by)})`,
    withoutAccents: (text) => text,
  });

export { searchCopyOf };
