import { holdsEveryWord } from '@ValenceCore/functions/holdsEveryWord';
import { searchFormsOf } from '@ValenceCore/functions/searchFormsOf';

/**
 * Whether a name holds what was typed, whatever the case, accents or punctuation of either, or holds
 * every word of it in another order. Typing nothing but punctuation looks for exactly that.
 *
 * @param name - The name.
 * @param search - What was typed.
 * @returns Whether it holds it, or true where nothing was typed.
 */
const holdsSearch = (name: string, search: string): boolean => {
  const wanted = searchFormsOf(search);

  if (wanted.joined === '') {
    return name.includes(search.trim());
  }

  const held = searchFormsOf(name);

  return (
    [held.parted, held.joined].some(
      (form) => form.includes(wanted.parted) || form.includes(wanted.joined),
    ) || holdsEveryWord(name, search)
  );
};

export { holdsSearch };
