import { holdsSearch } from '@ValenceCore/functions/holdsSearch';
import { searchFormsOf } from '@ValenceCore/functions/searchFormsOf';

const EXACT = 0;

const STARTS = 1;

const WORD_STARTS = 2;

const CONTAINS = 3;

const ELSEWHERE = 4;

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
 * and last, a title that only matched on its description or cast. The best of the names given wins,
 * so an episode is ranked by its series as well as its own title. Case, accents and punctuation
 * count for nothing.
 *
 * @param names - The title, and any other name it goes by, such as its series.
 * @param search - What was typed.
 * @returns The rank, from 0 for an exact title to 4 for no match in any name.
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
      );
    }),
  );
};

export { searchRankOf };
