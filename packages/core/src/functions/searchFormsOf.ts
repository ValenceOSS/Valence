import { foldForSearch } from '@ValenceCore/functions/foldForSearch';
import { SEARCH_PUNCTUATION } from '@ValenceCore/functions/SEARCH_PUNCTUATION';

type SearchForms = { parted: string; joined: string };

const APOSTROPHES = new RegExp(SEARCH_PUNCTUATION.apostrophes, 'g');

const AMPERSANDS = new RegExp(SEARCH_PUNCTUATION.ampersands, 'g');

const MARKS = new RegExp(SEARCH_PUNCTUATION.marks, 'g');

/**
 * The two ways a name reads without its punctuation or accents, so that nobody has to type them:
 * with each mark read as a space, "Spider-Man" as "spider man", and with each taken out, as
 * "spiderman". An apostrophe is taken out of both, and an ampersand among words is read as "and".
 *
 * @param said - The name, or what was typed.
 * @returns Both forms, each empty where there is nothing but punctuation.
 */
const searchFormsOf = (said: string): SearchForms => {
  const whole = said.replaceAll(SEARCH_PUNCTUATION.between, ' ').replace(APOSTROPHES, '');

  if (foldForSearch(whole.replace(AMPERSANDS, ' ')).replace(MARKS, '').trim() === '') {
    return { parted: '', joined: '' };
  }

  const plain = foldForSearch(whole.replace(AMPERSANDS, ' and '));

  return {
    parted: foldForSearch(plain.replace(MARKS, ' ')),
    joined: foldForSearch(plain.replace(MARKS, '')),
  };
};

export type { SearchForms };

export { searchFormsOf };
