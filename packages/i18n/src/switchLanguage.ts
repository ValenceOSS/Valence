import { i18n } from "@ValenceI18n/i18n";
import type { Language } from "@ValenceI18n/LANGUAGES";

/**
 * Makes every later `t` in this process speak a language, from its words; anything the words do not
 * hold is said in English, so a string added since they were translated still reads.
 *
 * @param language - The language to speak.
 * @param words - Its words by key, or nothing for English.
 */
const switchLanguage = (language: Language, words: Readonly<Record<string, string>> = {}): void => {
  if (language !== "en") {
    i18n.addResourceBundle(language, "translation", words, false, true);
  }

  void i18n.changeLanguage(language);
};

export { switchLanguage };
