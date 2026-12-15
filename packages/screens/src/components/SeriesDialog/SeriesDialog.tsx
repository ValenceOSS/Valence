import { X as XIcon } from '@keyline-icons/react';
import { seriesAuthors } from '@ValenceClient/books/seriesAuthors';
import { Button } from '@ValenceUI/Button';
import { Dialog } from '@ValenceUI/Dialog';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { Icon } from '@ValenceUI/Icon';
import { BookRow } from '@ValenceScreens/components/BookRow/BookRow';
import type { SeriesDialogProps } from './SeriesDialog.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

/**
 * A series of books opened from its card on the shelf: every book in it, in the order they are
 * read, each wearing its place on its cover, and each opening as any book does.
 *
 * @param series - The series, or nothing while none is open.
 * @param isOpen - Whether it is open, where it is kept while it stands aside, such as while one of
 *   its books is open; open whenever there is a series, otherwise.
 * @param isHeard - Whether these are audiobooks, drawn in the shape their library chooses.
 * @param onClose - Told to close it.
 * @param onOpen - Told which book was chosen.
 */
const SeriesDialog = ({
  series,
  isOpen = series !== null,
  isHeard = false,
  onClose,
  onOpen,
}: SeriesDialogProps) => {
  const authors = series === null ? [] : seriesAuthors(series);

  return (
    <Dialog label={series?.name ?? say('common.aSeries2')} isOpen={isOpen} onClose={onClose}>
      <DialogTitle
        size="compact"
        title={series?.name ?? ''}
        detail={[sayCount('common.count.books', series?.books.length ?? 0), ...authors].join(' · ')}
      >
        <Button variant="ghost" size="sm" isIconOnly label={say('common.close')} onClick={onClose}>
          <Icon of={XIcon} size={16} />
        </Button>
      </DialogTitle>

      <DialogContent className="p-4 sm:p-6">
        {series === null ? null : (
          <BookRow
            title={say('screens.seriesDialog.inOrder')}
            books={series.books}
            isHeard={isHeard}
            onOpen={onOpen}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};

SeriesDialog.displayName = 'SeriesDialog';

export { SeriesDialog };
