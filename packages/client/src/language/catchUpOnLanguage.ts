import type { Language } from "@ValenceI18n/LANGUAGES";
import { currentLanguage } from "@ValenceI18n/currentLanguage";
import { switchLanguage } from "@ValenceI18n/switchLanguage";
import { fetchLanguagesInUse } from "@ValenceClient/language/fetchLanguagesInUse";
import { fetchTheWords } from "@ValenceClient/language/fetchTheWords";
import { languageToSpeak } from "@ValenceClient/language/languageToSpeak";
import { readKeptWords } from "@ValenceClient/language/readKeptWords";
import { tellOfNewWords } from "@ValenceClient/language/tellOfNewWords";
import { thisDevicesLanguages } from "@ValenceClient/language/thisDevicesLanguages";

/**
 * Brings an app that fetches its words from its server up to date with the languages chosen there:
 * asks which the server and the profile watching chose, speaks the language that makes this device
 * speak at once where it already has its words, and fetches them where it does not.
 *
 * @returns The language this device should now speak, whose words may still be on their way.
 */
const catchUpOnLanguage = async (): Promise<Language> => {
  await fetchLanguagesInUse();

  const language = languageToSpeak(thisDevicesLanguages());
  const kept = readKeptWords();

  if (language !== currentLanguage() && (language === "en" || kept?.language === language)) {
    switchLanguage(language, kept?.language === language ? kept.words : {});
    tellOfNewWords();
  }

  await fetchTheWords(language);

  return language;
};

export { catchUpOnLanguage };
