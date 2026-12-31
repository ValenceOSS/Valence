import { partsOf } from "@ValenceI18n/partsOf";
import type { CountedKey } from "@ValenceI18n/CountedKey";
import type { StringKey } from "@ValenceI18n/StringKey";
import { t } from "@ValenceI18n/t";

/**
 * Translates a string into parts, putting each filling where its gap falls, for a sentence whose gap
 * holds an element such as a link. With a count, the form for that many is used, and `{count}` is a
 * gap like any other.
 *
 * @param key - The string.
 * @param fillings - What fills each gap.
 * @param count - How many there are, for a counted string.
 * @returns The words and fillings in order.
 */
const tParts = <Filling>(
  key: StringKey | CountedKey,
  fillings: Readonly<Record<string, Filling>>,
  count?: number,
): (string | Filling)[] =>
  partsOf(
    count === undefined
      ? t(key, { skipInterpolation: true })
      : t(key, { count, skipInterpolation: true }),
    fillings,
  );

export { tParts };
