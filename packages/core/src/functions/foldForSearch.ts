import { PLAIN_LETTERS } from '@ValenceCore/functions/PLAIN_LETTERS';

const ACCENTS = /[\u0300-\u036f]+/gu;

/**
 * Folds what was typed and what it is compared with to the same shape: lower case, accents
 * dropped, letters such as "ø" and "æ" spelled plainly, and runs of spaces made one, so "Amélie" is
 * found by "amelie" and "the  office" by "the office".
 *
 * @param said - The words to fold.
 * @returns The folded words.
 */
const foldForSearch = (said: string): string =>
  PLAIN_LETTERS.reduce(
    (text, [letter, plain]) => text.replaceAll(letter, plain),
    said.toLowerCase().normalize('NFKD').replace(ACCENTS, '').normalize('NFKC'),
  )
    .toLowerCase()
    .replace(/\s+/gu, ' ')
    .trim();

export { foldForSearch };
