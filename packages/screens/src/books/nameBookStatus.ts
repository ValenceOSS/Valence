import type { BookStatus } from '@ValenceClient/books/bookStatusOf';
import { say } from '@ValenceI18n/say';

/**
 * What a stage somebody is at with a book is called: a book heard to the end is finished, one read
 * to the end is read.
 *
 * @param status - The stage.
 * @param keeps - Whether the book is one to read or to hear.
 * @returns Its name.
 */
const nameBookStatus = (status: BookStatus, keeps: 'read' | 'heard'): string =>
  status === 'notStarted'
    ? say('screens.smartRules.notStarted')
    : status === 'inProgress'
      ? say('common.inProgress')
      : status === 'didNotFinish'
        ? say('screens.bookDialog.didNotFinish')
        : keeps === 'heard'
          ? say('common.finished')
          : say('common.read');

export { nameBookStatus };
