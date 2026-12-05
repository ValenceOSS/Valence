/**
 * The words of a text, lower case, without accents or punctuation.
 *
 * @param text - The text.
 * @returns Its words.
 */
const wordsOf = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/\([^)]*\)|\[[^\]]*\]/gu, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/**
 * Every name a title might be found by: the whole of it, and each part either side of a colon, since
 * one shop calls a book "Mistborn: The Final Empire" and another "The Final Empire".
 *
 * @param title - The title.
 * @returns Its names.
 */
const namesOf = (title: string): Set<string> =>
  new Set([title, ...title.split(':')].map(wordsOf).filter((name) => name !== ''));

/**
 * Whether two listings are the same book: by the same author's surname, and with one's whole title
 * the other's whole title or a part of it either side of a colon. Two parts alone do not make a
 * match, since a series' name often heads every title in it.
 *
 * @param one - One listing's title and author.
 * @param other - The other's.
 * @returns Whether they are the same book.
 */
const isSameBook = (
  one: { title: string; author: string | null | undefined },
  other: { title: string; author: string | null | undefined },
): boolean => {
  const surname = (author: string | null | undefined) =>
    author === null || author === undefined ? '' : (wordsOf(author).split(' ').at(-1) ?? '');

  return (
    surname(one.author) === surname(other.author) &&
    (namesOf(other.title).has(wordsOf(one.title)) || namesOf(one.title).has(wordsOf(other.title)))
  );
};

export { isSameBook };
