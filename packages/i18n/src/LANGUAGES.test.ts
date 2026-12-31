import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LANGUAGES } from "@ValenceI18n/LANGUAGES";
import { LOCALES } from "@ValenceI18n/LOCALES";
import { problemsWithTranslation } from "@ValenceI18n/problemsWithTranslation";
import { readWords } from "@ValenceI18n/readWords";

/**
 * Reads one language's words.
 *
 * @param language - The language.
 * @returns Its words by key.
 */
const wordsOf = (language: string) => readWords(join(LOCALES, `${language}.json`));

describe("LANGUAGES", () => {
  it.each(LANGUAGES.filter((language) => language !== "en"))(
    "has a %s strings file in step with the English",
    (language) => {
      expect(problemsWithTranslation(wordsOf("en"), wordsOf(language))).toEqual([]);
    },
  );
});
