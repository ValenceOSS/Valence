import { gapsIn } from "@ValenceI18n/gapsIn";
import { PLURAL_FORM } from "@ValenceI18n/PLURAL_FORM";
import type { Words } from "@ValenceI18n/Words";

/**
 * Finds where a translation is out of step with the English: a key missing or not in the English,
 * and words that fill different gaps from the English they translate.
 *
 * @param english - The English words.
 * @param translation - The language's words.
 * @returns Each problem, said plainly; none where the two are in step.
 */
const problemsWithTranslation = (english: Words, translation: Words): string[] => {
  const problems: string[] = [];

  Object.keys(english)
    .filter((key) => !(key in translation))
    .forEach((key) => {
      problems.push(`${key} is missing`);
    });

  Object.entries(translation).forEach(([key, text]) => {
    const plural = PLURAL_FORM.exec(key);
    const other = plural === null ? undefined : `${plural[1] ?? ""}.other`;
    const source = english[key] ?? (other === undefined ? undefined : english[other]);

    if (source === undefined) {
      problems.push(`${key} is not in the English`);

      return;
    }

    const isCounted = other !== undefined && other in english;
    const gaps = gapsIn(text)
      .filter((gap) => !isCounted || gap !== "count")
      .sort();
    const englishGaps = gapsIn(source)
      .filter((gap) => !isCounted || gap !== "count")
      .sort();

    if (gaps.join() !== englishGaps.join()) {
      problems.push(
        `${key} fills {${gaps.join("}, {")}} where the English fills {${englishGaps.join("}, {")}}`,
      );
    }
  });

  return problems;
};

export { problemsWithTranslation };
