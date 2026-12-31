import { scoreAudiobookMatch } from "@ValenceServer/books/matching/scoreAudiobookMatch";
import type { AudiobookMatch } from "@ValenceContracts/schemas/AudiobookMatch";
import type { MatchSubject } from "@ValenceServer/books/matching/scoreAudiobookMatch";

const SURE = 85;

const CLEAR_LEAD = 8;

/**
 * The recording an audiobook can be matched to without asking anybody, where there is one: the best
 * scoring, scoring high, and clearly ahead of the next. Two recordings close together — the same book
 * read by two narrators, say — are left for a person, since a wrong match is worse than none. A
 * recording sharing no word of the book's title is no candidate at all, so a search that found only
 * those found nothing.
 *
 * @param subject - The audiobook on the shelf.
 * @param matches - What the catalogues found.
 * @returns The best, with its score, and whether it is sure enough to apply; nothing where none was found.
 */
const pickConfidentMatch = <Match extends AudiobookMatch>(
  subject: MatchSubject,
  matches: readonly Match[],
): { match: Match; score: number; isSure: boolean } | null => {
  const scored = matches
    .map((match) => ({ match, score: scoreAudiobookMatch(subject, match) }))
    .filter((one) => one.score > 0)
    .toSorted((one, other) => other.score - one.score);
  const [best, next] = scored;

  if (best === undefined) {
    return null;
  }

  return {
    ...best,
    isSure: best.score >= SURE && (next === undefined || best.score - next.score >= CLEAR_LEAD),
  };
};

export { pickConfidentMatch };
