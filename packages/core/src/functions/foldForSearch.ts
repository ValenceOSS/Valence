/**
 * Folds what was typed and what it is compared with to the same shape: lower case, accents
 * dropped, and runs of spaces made one, so "Amélie" is found by "amelie" and "the  office" by
 * "the office".
 *
 * @param said - The words to fold.
 * @returns The folded words.
 */
const foldForSearch = (said: string): string =>
  said
    .normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/gu, ' ')
    .trim();

export { foldForSearch };
