import { holdsEveryWord } from '@ValenceCore/functions/holdsEveryWord';
import { holdsSearch } from '@ValenceCore/functions/holdsSearch';
import { searchFormsOf } from '@ValenceCore/functions/searchFormsOf';

const EXACT = 0;

const STARTS = 1;

const WORD_STARTS = 2;

const CONTAINS = 3;

const EVERY_WORD = 4;

const ELSEWHERE = 5;

/**
 * How well one form of a name answers the same form of what was typed.
 *
 * @param held - The name.
 * @param wanted - What was typed.
 * @returns The rank.
 */
const rankOfForm = (held: string, wanted: string): number =>
  held === wanted
    ? EXACT
    : held.startsWith(wanted)
      ? STARTS
      : held.includes(` ${wanted}`)
        ? WORD_STARTS
        : held.includes(wanted)
          ? CONTAINS
          : ELSEWHERE;

/**
 * How well a title answers a search, as a rank where lower is better: the title is exactly what was
 * typed, then it starts with it, then one of its words starts with it, then it holds it anywhere,
 * then it holds every word of it in another order, and last, a title that only matched on something
 * else, such as its cast. The best of the names given wins. Case, accents and punctuation count for
 * nothing.
 *
 * @param names - The title, and any other name it goes by.
 * @param search - What was typed.
 * @returns The rank, from 0 for an exact title to 5 for no match in any name.
 */
const searchRankOf = (names: readonly (string | null | undefined)[], search: string): number => {
  const said = names.filter((name) => name !== null && name !== undefined);
  const wanted = searchFormsOf(search);

  if (wanted.joined === '') {
    return search.trim() !== '' && said.some((name) => holdsSearch(name, search))
      ? CONTAINS
      : ELSEWHERE;
  }

  return Math.min(
    ELSEWHERE,
    ...said.map((name) => {
      const held = searchFormsOf(name);

      return Math.min(
        rankOfForm(held.parted, wanted.parted),
        rankOfForm(held.joined, wanted.joined),
        holdsEveryWord(name, search) ? EVERY_WORD : ELSEWHERE,
      );
    }),
  );
};

export { searchRankOf };
