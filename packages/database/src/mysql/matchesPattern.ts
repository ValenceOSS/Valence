import { sql } from 'drizzle-orm';
import type { Column, SQL } from 'drizzle-orm';

/**
 * Whether some text matches a regular expression anywhere, with `regexp`, which MySQL and MariaDB share.
 *
 * @param text - The column, or an expression that is text.
 * @param pattern - The regular expression.
 * @returns The condition.
 */
const matchesPattern = (text: Column | SQL, pattern: string): SQL => sql`${text} regexp ${pattern}`;

export { matchesPattern };
