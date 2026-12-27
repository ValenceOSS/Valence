import type { Column, SQL } from 'drizzle-orm';
import { searchPatternOf } from '@ValenceCore/functions/searchPatternOf';
import { containsInsensitively } from '@ValenceDatabase/containsInsensitively';
import { likeLiterally } from '@ValenceDatabase/likeLiterally';
import { matchesPattern } from '@ValenceDatabase/matchesPattern';

/**
 * The condition that a column holds what was typed, whatever the case, accents or punctuation of
 * either, so "mr example" finds "Mr. Éxample". Typing nothing but punctuation looks for exactly that.
 *
 * @param column - What is searched.
 * @param search - What was typed.
 * @returns The condition.
 */
const answersSearch = (column: Column | SQL, search: string): SQL => {
  const pattern = searchPatternOf(search);

  return pattern === null
    ? containsInsensitively(column, `%${likeLiterally(search.trim())}%`)
    : matchesPattern(column, pattern.holds);
};

export { answersSearch };
