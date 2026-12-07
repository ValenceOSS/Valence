import { titleWordsOf } from '@ValenceServer/books/matching/titleWordsOf';

/**
 * Whether a book's title is another book's, or holds it whole among others, as "1984 / Animal Farm"
 * holds "Animal Farm" — the book itself, or a collection with it in, either way nothing to offer
 * beside it.
 *
 * @param title - The book's title.
 * @param own - The other book's title.
 * @returns Whether it is that book or holds it.
 */
const includesTitle = (title: string, own: string): boolean => {
  const words = titleWordsOf(own);

  return words !== '' && ` ${titleWordsOf(title)} `.includes(` ${words} `);
};

export { includesTitle };
