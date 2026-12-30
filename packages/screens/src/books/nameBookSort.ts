import type { BookSort } from '@ValenceScreens/books/BOOK_SORTS';
import { t } from '@ValenceI18n/t';

/**
 * What an order of books is called.
 *
 * @param sort - The order.
 * @returns Its name.
 */
const nameBookSort = (sort: BookSort): string =>
  sort === 'author'
    ? t('screens.bookLibrary.author')
    : sort === 'added'
      ? t('common.recentlyAdded')
      : sort === 'newest'
        ? t('screens.bookLibrary.byNewest')
        : t('common.title');

export { nameBookSort };
