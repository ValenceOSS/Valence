import { plainTextOf } from '@ValenceCore/functions/plainTextOf';

const CUT_SHORT = /(?:\.\.\.|…)\s*$/u;

/**
 * Words of a description as they read, whatever markup or spacing they came in.
 *
 * @param text - The description.
 * @returns Its words, one space apart.
 */
const wordsOf = (text: string): string => plainTextOf(text).replace(/\s+/gu, ' ').trim();

/**
 * What a book is about, from what the library keeps or, where that is only the first lines of what
 * is known about it now, cut short, from what is known: Audible hands out a few lines ending in an
 * ellipsis beside the whole description, and a book matched to those lines keeps them. A
 * description that is not a cut-down copy of the one known, such as one somebody wrote, is kept as
 * it is.
 *
 * @param kept - What the library keeps, where anything.
 * @param known - What is known about the book now, where anything.
 * @returns The fuller of the two where one is the other cut short, otherwise what is kept.
 */
const fullerOverview = (kept: string | null, known: string | null): string | null => {
  if (kept === null) {
    return known;
  }

  if (known === null || !CUT_SHORT.test(kept)) {
    return kept;
  }

  const opening = wordsOf(kept).replace(CUT_SHORT, '').trim();
  const whole = wordsOf(known);

  return opening !== '' && whole.length > opening.length && whole.startsWith(opening)
    ? known
    : kept;
};

export { fullerOverview };
