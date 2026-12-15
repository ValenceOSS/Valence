import { scoreSearchMatch } from '@ValenceCore/functions/scoreSearchMatch';
import type { SearchField } from '@ValenceCore/functions/scoreSearchMatch';

/**
 * Orders what a search found by how well each answers what was typed, forgiving typos and words
 * only half typed. What answers equally well keeps the order it came in, and what does not answer
 * at all — something a catalogue found by words it does not show — goes last rather than being
 * dropped.
 *
 * @param found - What was found, in the order it came.
 * @param search - What was typed.
 * @param fieldsOf - The names each is found by, each with its weight.
 * @returns The same things, best answers first.
 */
const rankBySearchScore = <T>(
  found: readonly T[],
  search: string,
  fieldsOf: (one: T) => readonly SearchField[],
): T[] =>
  found
    .map((one, at) => ({ one, at, score: scoreSearchMatch(search, fieldsOf(one)) ?? -1 }))
    .sort((first, second) => second.score - first.score || first.at - second.at)
    .map(({ one }) => one);

export { rankBySearchScore };
