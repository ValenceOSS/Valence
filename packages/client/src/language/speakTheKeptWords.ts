import type { Language } from "@ValenceI18n/LANGUAGES";
import { switchLanguage } from "@ValenceI18n/switchLanguage";
import { languageToSpeak } from "@ValenceClient/language/languageToSpeak";
import { readKeptWords } from "@ValenceClient/language/readKeptWords";

/**
 * Gets an app that fetches its words from its server speaking at once, before it has asked the
 * server anything: in the words it kept from last time where they are the language it should
 * speak, and in English until then.
 *
 * @param wanted - The device's languages, most wanted first.
 * @returns The language the app should speak, whose words may still be on their way.
 */
const speakTheKeptWords = (wanted: readonly string[]): Language => {
  const language = languageToSpeak(wanted);
  const kept = readKeptWords();

  if (language !== "en" && kept !== null && kept.language === language) {
    switchLanguage(language, kept.words);
  } else {
    switchLanguage("en");
  }

  return language;
};

export { speakTheKeptWords };
