import { sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { SEARCH_PUNCTUATION } from "@ValenceCore/functions/SEARCH_PUNCTUATION";
import { searchCopyWith } from "@ValenceServer/db/searchCopyWith";

const ACCENTS = SEARCH_PUNCTUATION.accents.replaceAll(/\\u([0-9a-f]{4})/g, "\\x{$1}");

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
  sql.raw(`'${text.replaceAll("\\", "\\\\").replaceAll("'", "''")}'`);

/**
 * Replaces everything a regular expression matches.
 *
 * @param text - The text.
 * @param pattern - The regular expression.
 * @param by - What goes in place of each match.
 * @returns The expression.
 */
const replaced = (text: SQL, pattern: string, by: string): SQL =>
  sql`regexp_replace(${text}, ${written(pattern)}, ${written(by)})`;

/**
 * The expression for the copy of some text that searches read, as MySQL and MariaDB work it out. It
 * drops the marks written apart from their letters, and keeps the accents that are part of one, which
 * the collation of the column holding it reads past.
 *
 * @param texts - The text, or several kept apart.
 * @returns The expression.
 */
const searchCopyOf = (...texts: SQL[]): SQL =>
  searchCopyWith(texts.map(readPastAccents), {
    joined: (parts) => sql`concat(${sql.join([...parts], sql`, `)})`,
    replaced,
    withoutAccents: (text) => replaced(text, ACCENTS, ""),
  });

export { searchCopyOf };
