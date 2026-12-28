import { sql } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import { SEARCH_PUNCTUATION } from '@ValenceCore/functions/SEARCH_PUNCTUATION';

const BETWEEN = sql.raw(`'${SEARCH_PUNCTUATION.between}'`);

/**
 * The name of everybody in a JSON list of people as one text, each kept apart from the next.
 *
 * @param column - The column holding the list.
 * @returns The expression, missing where there is no list.
 */
const namesWithin = (column: SQL): SQL =>
  sql`replace(jsonb_path_query_array(${column}, '$[*].name')::text, '", "', ${BETWEEN})`;

export { namesWithin };
