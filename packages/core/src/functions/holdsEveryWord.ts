import { holdsWords } from '@ValenceCore/functions/holdsWords';
import { searchFormsOf } from '@ValenceCore/functions/searchFormsOf';

/**
 * Whether a name holds every word typed, in any order, so "potter goblet" finds "Harry Potter and
 * the Goblet of Fire". The last word may still be being typed, so it only has to start one.
 *
 * @param name - The name.
 * @param search - What was typed.
 * @returns Whether it holds them all, and never where fewer than two words were typed.
 */
const holdsEveryWord = (name: string, search: string): boolean => {
  const words = searchFormsOf(search).parted.split(' ');

  return (
    words.length > 1 &&
    words.every((word, at) => holdsWords(name, word, at === words.length - 1 ? 'started' : 'whole'))
  );
};

export { holdsEveryWord };
