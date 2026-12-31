import { PLURAL_FORM } from "@ValenceI18n/PLURAL_FORM";
import type { Words } from "@ValenceI18n/Words";

/**
 * Brings a translation into step with the English: the English keys in the English order, each
 * holding its translation or, until it is translated, the English. Forms for counts that only the
 * language has, such as `.few`, are kept beside the `.other` they belong to; keys the English no
 * longer has are dropped.
 *
 * @param english - The English words.
 * @param translation - The language's words as they are.
 * @returns The language's words in step with the English.
 */
const alignTranslation = (english: Words, translation: Words): Record<string, string> => {
  const extraFormsOf = (other: string): [string, string][] =>
    Object.entries(translation).filter(([key]) => {
      const plural = PLURAL_FORM.exec(key);

      return plural !== null && `${plural[1] ?? ""}.other` === other && !(key in english);
    });

  return Object.fromEntries(
    Object.entries(english).flatMap(([key, text]): [string, string][] => {
      const aligned: [string, string] = [key, translation[key] ?? text];

      return key.endsWith(".other") ? [...extraFormsOf(key), aligned] : [aligned];
    }),
  );
};

export { alignTranslation };
