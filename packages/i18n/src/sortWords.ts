import type { Words } from "@ValenceI18n/Words";

/**
 * Puts a language's words in key order, so the files read and change the same way every time.
 *
 * @param words - The words by key.
 * @returns The same words, in key order.
 */
const sortWords = (words: Words): Record<string, string> =>
  Object.fromEntries(
    Object.entries(words).sort(([left], [right]) => left.localeCompare(right, "en")),
  );

export { sortWords };
