import { i18n } from "@ValenceI18n/i18n";

/**
 * Writes names as one list in the language being spoken, such as "a, b and c".
 *
 * @param names - The names.
 * @returns The list.
 */
const formatList = (names: readonly string[]): string =>
  new Intl.ListFormat(i18n.language, { type: "conjunction" }).format(names);

export { formatList };
