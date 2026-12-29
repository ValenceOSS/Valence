import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LANGUAGES } from './LANGUAGES';
import { LOCALES } from './LOCALES';
import { problemsWithTranslation } from './problemsWithTranslation';
import { readWords } from './readWords';

/**
 * Reads one language's words.
 *
 * @param language - The language.
 * @returns Its words by key.
 */
const wordsOf = (language: string) => readWords(join(LOCALES, `${language}.json`));

describe('LANGUAGES', () => {
  it.each(LANGUAGES.filter((language) => language !== 'en'))(
    'has a %s strings file in step with the English',
    (language) => {
      expect(problemsWithTranslation(wordsOf('en'), wordsOf(language))).toEqual([]);
    },
  );
});
