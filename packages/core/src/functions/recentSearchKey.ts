/**
 * What two searches are compared by, so the same words typed with other capitals or spacing are one
 * search.
 *
 * @param words - What was searched for.
 * @returns The words in lower case, with each run of space made one.
 */
const recentSearchKey = (words: string): string => words.trim().replace(/\s+/gu, " ").toLowerCase();

export { recentSearchKey };
