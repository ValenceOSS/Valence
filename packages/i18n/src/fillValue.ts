import { STOP_MARK } from "@ValenceI18n/STOP_MARK";

const ENDS_A_SENTENCE = /[.!?…]$/u;

/**
 * Writes one value into a string as i18next fills it: a count in the language's own way of writing
 * numbers, words that end a sentence marked so the full stop after them can be dropped, and a value
 * that was never given left as its gap, so it shows rather than vanishes.
 *
 * @param value - What fills the gap, or nothing where none was given.
 * @param _format - The format named in the gap, which Valence's strings do not use.
 * @param language - The language being spoken.
 * @param options - What i18next knows of the gap, its name among them.
 * @returns The words to write in the gap.
 */
const fillValue = (
  value: string | number | undefined,
  _format: string | undefined,
  language: string | undefined,
  options:
    | {
        readonly [name: string]: string | number | boolean | object | null | undefined;
        readonly interpolationkey?: string | undefined;
      }
    | undefined,
): string => {
  if (value === undefined) {
    return `{${options?.interpolationkey ?? ""}}`;
  }

  if (typeof value === "number") {
    return options?.interpolationkey === "count" ? value.toLocaleString(language) : `${value}`;
  }

  return ENDS_A_SENTENCE.test(value) ? `${value}${STOP_MARK}` : value;
};

export { fillValue };
