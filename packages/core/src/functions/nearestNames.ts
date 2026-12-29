import { searchFormsOf } from '@ValenceCore/functions/searchFormsOf';
import { slipsFrom } from '@ValenceCore/functions/slipsFrom';

const MOST_NAMES = 20;

/**
 * The names what was typed is most likely a slip for: those the fewest slips from it, and none that
 * are further, so one obvious answer is not lost among ones that are only similar.
 *
 * @param names - Every name there is.
 * @param search - What was typed.
 * @returns The nearest names, or none where nothing is near.
 */
const nearestNames = (names: readonly string[], search: string): string[] => {
  const wanted = searchFormsOf(search);
  let fewest = Infinity;
  let nearest: string[] = [];

  for (const name of names) {
    const slips = slipsFrom(name, wanted);

    if (slips === null || slips > fewest) {
      continue;
    }

    if (slips < fewest) {
      fewest = slips;
      nearest = [];
    }

    nearest.push(name);
  }

  return nearest.slice(0, MOST_NAMES);
};

export { nearestNames };
