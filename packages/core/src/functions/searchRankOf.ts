import { holdsSearch } from '@ValenceCore/functions/holdsSearch';
import { searchPatternOf } from '@ValenceCore/functions/searchPatternOf';

const EXACT = 0;

const STARTS = 1;

const WORD_STARTS = 2;

const CONTAINS = 3;

const ELSEWHERE = 4;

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
  const pattern = searchPatternOf(search);

  if (pattern === null) {
    return search.trim() !== '' && said.some((name) => holdsSearch(name, search))
      ? CONTAINS
      : ELSEWHERE;
  }

  const isAnsweredBy = (how: string): boolean => {
    const asked = new RegExp(how, 'u');

    return said.some((name) => asked.test(name));
  };

  return isAnsweredBy(pattern.whole)
    ? EXACT
    : isAnsweredBy(pattern.starts)
      ? STARTS
      : isAnsweredBy(pattern.startsAWord)
        ? WORD_STARTS
        : isAnsweredBy(pattern.holds)
          ? CONTAINS
          : ELSEWHERE;
};

export { searchRankOf };
