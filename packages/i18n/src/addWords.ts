import { i18n } from './i18n';
import type { Language } from './LANGUAGES';

/**
 * Puts a language's words in place of the ones it had, so anything translated afterwards uses them.
 *
 * @param language - The language.
 * @param words - Its words by key.
 */
const addWords = (language: Language, words: Readonly<Record<string, string>>): void => {
  i18n.addResourceBundle(language, 'translation', words, false, true);
};

export { addWords };
