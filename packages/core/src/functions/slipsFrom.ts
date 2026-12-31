import { searchFormsOf } from "@ValenceCore/functions/searchFormsOf";
import type { SearchForms } from "@ValenceCore/functions/searchFormsOf";
import { typoDistance } from "@ValenceCore/functions/typoDistance";

const ENOUGH_FOR_A_START = 6;

/**
 * How many slips something typed may hold and still be taken for a name: none in three letters or
 * fewer, where nearly anything is one slip from anything else, one in a middling run and two in a
 * long one.
 *
 * @param letters - What was typed.
 * @returns The slips allowed.
 */
const slipsAllowed = (letters: string): number =>
  letters.length <= 3 ? 0 : letters.length <= 7 ? 1 : 2;

/**
 * The slips between what was typed and what may have been meant, a wrong first letter counting as
 * two: people seldom get that one wrong, and another first letter mostly makes another word.
 *
 * @param typed - What was typed.
 * @param meant - What it is compared with.
 * @param most - The most slips worth counting.
 * @returns The slips, or more than `most` where there are more than that.
 */
const slipsBetween = (typed: string, meant: string, most: number): number => {
  const slips = typoDistance(typed, meant, most);

  return slips > 0 && typed[0] !== meant[0] ? slips + 1 : slips;
};

/**
 * The fewest slips between what was typed and a run of a name's words, read without the
 * spaces, so a space left out or put in the wrong place is no slip at all. Enough letters may also
 * be the start of one, for somebody still typing; a few letters are near the start of too much.
 *
 * @param words - The words of the name.
 * @param typed - What was typed, without spaces.
 * @param mostWords - How many words the run may be of.
 * @returns The slips, or more than are allowed where nothing in the name is near it.
 */
const slipsInARun = (words: readonly string[], typed: string, mostWords: number): number => {
  const allowed = slipsAllowed(typed);
  let fewest = allowed + 1;

  for (let from = 0; from < words.length; from += 1) {
    let run = "";

    for (let to = from; to < Math.min(words.length, from + mostWords); to += 1) {
      run += words[to] ?? "";

      if (run.length >= typed.length - allowed) {
        fewest = Math.min(
          fewest,
          slipsBetween(typed, run, allowed),
          typed.length < ENOUGH_FOR_A_START && !run.startsWith(typed)
            ? allowed + 1
            : slipsBetween(typed, run.slice(0, typed.length), allowed),
        );

        if (run.length > typed.length + allowed || fewest === 0) {
          break;
        }
      }
    }
  }

  return fewest;
};

/**
 * How many slips of the keyboard what was typed is from a name, for a search that found nothing
 * called exactly that: letters missed, doubled, swapped or mistaken, in the whole of it or in any of
 * its words, which may be in another order, each standing for one word typed. Case, accents and punctuation are not slips.
 *
 * @param name - The name.
 * @param wanted - What was typed, tidied for searching.
 * @returns The slips, or null where they are too many for the name to be what was meant.
 */
const slipsFrom = (name: string, wanted: SearchForms): number | null => {
  if (wanted.joined === "") {
    return null;
  }

  const words = searchFormsOf(name).parted.split(" ");
  const together = wanted.parted.replaceAll(" ", "");
  const whole = slipsInARun(words, together, words.length);

  if (whole <= slipsAllowed(together)) {
    return whole;
  }

  const left = [...words];
  let slips = 0;

  for (const word of wanted.parted.split(" ").sort((one, other) => other.length - one.length)) {
    const each = left.map((one) => slipsInARun([one], word, 1));
    const fewest = Math.min(...each);

    if (fewest > slipsAllowed(word)) {
      return null;
    }

    left.splice(each.indexOf(fewest), 1);
    slips += fewest;
  }

  return slips;
};

export { slipsFrom };
