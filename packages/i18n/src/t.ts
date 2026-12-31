import type { CountedKey } from "./CountedKey";
import { i18n } from "./i18n";
import type { StringKey } from "./StringKey";
import type { TOptions } from "./TOptions";

/**
 * Translates a string into the language being spoken, filling its gaps from the options. A `count`
 * picks the form for that many, and a key with no words in the language is said in English.
 *
 * @param key - The string.
 * @param options - What fills its gaps, and any of i18next's options for it.
 * @returns The words.
 */
const t = (key: StringKey | CountedKey, options: TOptions = {}): string => i18n.t(key, options);

export { t };
