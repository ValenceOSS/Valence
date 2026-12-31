import { PLURAL_FORM } from "@ValenceI18n/PLURAL_FORM";
import type { Words } from "@ValenceI18n/Words";

/**
 * Finds what is wrong with the English strings and their notes for translators: keys out of order,
 * two keys with the same words, a counted string missing its other form, and a key with no note or
 * a note with no key.
 *
 * @param english - The English words.
 * @param notes - The note for each key.
 * @returns Each problem, said plainly; none where the strings are sound.
 */
const problemsWithEnglish = (english: Words, notes: Words): string[] => {
  const keys = Object.keys(english);
  const seenTexts = new Map<string, string>();
  const baseOf = (key: string) => PLURAL_FORM.exec(key)?.[1];
  const problems: string[] = [];

  keys.forEach((key, at) => {
    const text = english[key] ?? "";
    const before = keys[at - 1];

    if (before !== undefined && before.localeCompare(key, "en") > 0) {
      problems.push(`${key} comes before ${before} in key order`);
    }

    const twin = seenTexts.get(text);

    if (twin !== undefined && (baseOf(twin) === undefined || baseOf(twin) !== baseOf(key))) {
      problems.push(`${key} says the same as ${twin}: "${text}"`);
    }

    seenTexts.set(text, key);

    const plural = PLURAL_FORM.exec(key);

    if (plural !== null) {
      const partner = plural[2] === "one" ? "other" : "one";

      if (!(`${plural[1] ?? ""}.${partner}` in english)) {
        problems.push(`${key} has no .${partner} beside it`);
      }
    }

    if (!(key in notes)) {
      problems.push(`${key} has no note for translators`);
    }
  });

  Object.keys(notes)
    .filter((key) => !(key in english))
    .forEach((key) => {
      problems.push(`${key} has a note but no words`);
    });

  return problems;
};

export { problemsWithEnglish };
