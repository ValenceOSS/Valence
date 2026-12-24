import type { BookSort } from '@ValenceScreens/books/BOOK_SORTS';
import { say } from '@ValenceI18n/say';

/**
 * What an order of books is called.
 *
 * @param sort - The order.
 * @returns Its name.
 */
const nameBookSort = (sort: BookSort): string =>
  sort === 'author'
    ? say('screens.bookLibrary.author')
    : sort === 'added'
      ? say('common.recentlyAdded')
      : sort === 'newest'
        ? say('screens.bookLibrary.byNewest')
        : say('common.title');

export { nameBookSort };
