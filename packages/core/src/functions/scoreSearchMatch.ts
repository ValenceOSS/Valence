import { foldForSearch } from '@ValenceCore/functions/foldForSearch';
import { typoDistance } from '@ValenceCore/functions/typoDistance';

type SearchField = { text: string | null | undefined; weight: number };

const WHOLE_WORD = 1;

const WORD_START = 0.85;

const ONE_SLIP = 0.7;

const TWO_SLIPS = 0.55;

const INSIDE_A_WORD = 0.45;

const SAME_PHRASE = 1;

const STARTS_THE_PHRASE = 0.5;

const HOLDS_THE_PHRASE = 0.25;

/**
 * How many slips a word typed may hold and still be taken for the word meant: none in a word of
 * four letters or fewer, where one slip makes another word — "dune" is not "june" — one in a
 * middling one and two in a long one.
 *
 * @param word - The word typed.
 * @returns The slips allowed.
 */
const slipsAllowed = (word: string): number => (word.length <= 4 ? 0 : word.length <= 8 ? 1 : 2);

/**
 * The words of some text, folded.
 *
 * @param text - The text.
 * @returns Its words.
 */
const wordsOf = (text: string): string[] =>
  foldForSearch(text)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word !== '');

/**
 * How well one word typed answers one word of a name: the word itself, the start of it as somebody
 * is still typing, the word or its start with a slip or two, or found inside it.
 *
 * @param typed - The word typed.
 * @param word - The word of the name.
 * @returns How well, from 0 for not at all to 1 for the word itself.
 */
const wordMatch = (typed: string, word: string): number => {
  if (typed === word) {
    return WHOLE_WORD;
  }

  if (word.startsWith(typed)) {
    return WORD_START;
  }

  const allowed = slipsAllowed(typed);
  const slips =
    allowed === 0
      ? allowed + 1
      : Math.min(
          typoDistance(typed, word, allowed),
          typoDistance(typed, word.slice(0, typed.length), allowed),
        );

  if (slips <= allowed) {
    return slips === 1 ? ONE_SLIP : TWO_SLIPS;
  }

  return typed.length >= 3 && word.includes(typed) ? INSIDE_A_WORD : 0;
};

/**
 * How well something typed answers a thing with several names — a book's title, its authors and
 * its narrators, say — each weighed by how much a match on it counts. Every word typed must be found
 * in one of them, whole, as the start of a word, with a slip or two of the keyboard, or inside a
 * word; the words may be spread across the names, so "sanderson mistborn" finds Mistborn by Brandon
 * Sanderson. A name that is the whole of what was typed, or starts with it, counts for more.
 *
 * @param search - What was typed.
 * @param fields - The names, each with its weight.
 * @returns A score, higher for a closer answer, or null where a word typed is found in none of the
 *   names or nothing was typed.
 */
const scoreSearchMatch = (search: string, fields: readonly SearchField[]): number | null => {
  const typed = wordsOf(search);

  if (typed.length === 0) {
    return null;
  }

  const named = fields.flatMap((field) => {
    const words = wordsOf(field.text ?? '');

    return words.length === 0 ? [] : [{ words, phrase: words.join(' '), weight: field.weight }];
  });
  let total = 0;

  for (const word of typed) {
    const best = Math.max(
      0,
      ...named.map(
        (field) => field.weight * Math.max(0, ...field.words.map((one) => wordMatch(word, one))),
      ),
    );

    if (best === 0) {
      return null;
    }

    total += best;
  }

  const phrase = typed.join(' ');
  const bonus = Math.max(
    0,
    ...named.map(
      (field) =>
        field.weight *
        (field.phrase === phrase
          ? SAME_PHRASE
          : field.phrase.startsWith(phrase)
            ? STARTS_THE_PHRASE
            : field.phrase.includes(phrase)
              ? HOLDS_THE_PHRASE
              : 0),
    ),
  );

  return total / typed.length + bonus;
};

export type { SearchField };

export { scoreSearchMatch };
