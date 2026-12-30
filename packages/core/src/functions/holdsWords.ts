import { isWrittenWithoutSpaces } from '@ValenceCore/functions/isWrittenWithoutSpaces';
import { searchFormsOf } from '@ValenceCore/functions/searchFormsOf';

/**
 * Whether some text holds what was typed as words of its own, so "wall" is in "off the wall" and not
 * in "Wallace". A script without spaces between its words is looked for anywhere.
 *
 * @param text - The text.
 * @param search - What was typed.
 * @param ending - Whether the last word has to be whole, or may go on, as one still being typed does.
 * @returns Whether it holds them, and never where nothing but punctuation was typed.
 */
const holdsWords = (text: string, search: string, ending: 'whole' | 'started'): boolean => {
  const wanted = searchFormsOf(search);

  if (wanted.joined === '') {
    return false;
  }

  const held = searchFormsOf(text);
  const after = ending === 'whole' ? ' ' : '';

  return (['parted', 'joined'] as const).some((form) =>
    isWrittenWithoutSpaces(wanted[form])
      ? held[form].includes(wanted[form])
      : ` ${held[form]} `.includes(` ${wanted[form]}${after}`),
  );
};

export { holdsWords };
