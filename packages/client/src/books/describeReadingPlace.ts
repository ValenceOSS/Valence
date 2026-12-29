import type { BookReading } from '@ValenceContracts/schemas/Book';
import { t } from '@ValenceI18n/t';

/**
 * Says how far into a book somebody got: a share of it for text that reflows, and a page of a
 * chapter for a book of pages.
 *
 * @param reading - Where they are in it.
 * @returns What to say.
 */
const describeReadingPlace = (reading: BookReading): string => {
  if (reading.fraction !== null) {
    return t('common.percentRead', { percent: Math.round(reading.fraction * 100).toString() });
  }

  const page = (reading.pageNumber ?? 0) + 1;

  return reading.pageCount === null
    ? t('client.books.describeReadingPlace.chapterTitlePagePage', {
        chapterTitle: reading.chapterTitle,
        page: page.toString(),
      })
    : t('client.books.describeReadingPlace.chapterTitlePagePageOfPageCount', {
        chapterTitle: reading.chapterTitle,
        page: page.toString(),
        pageCount: reading.pageCount.toString(),
      });
};

export { describeReadingPlace };
