import { searchPatternOf } from '@ValenceCore/functions/searchPatternOf';

/**
 * Whether a name holds what was typed, whatever the case, accents or punctuation of either. Typing
 * nothing but punctuation looks for exactly that.
 *
 * @param name - The name.
 * @param search - What was typed.
 * @returns Whether it holds it, or true where nothing was typed.
 */
const holdsSearch = (name: string, search: string): boolean => {
  const pattern = searchPatternOf(search);

  return pattern === null
    ? name.includes(search.trim())
    : new RegExp(pattern.holds, 'u').test(name);
};

export { holdsSearch };
