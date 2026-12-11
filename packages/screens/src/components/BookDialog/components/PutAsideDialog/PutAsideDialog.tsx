import { useEffect, useState } from 'react';
import { X as XIcon } from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { Dialog } from '@ValenceUI/Dialog';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { Icon } from '@ValenceUI/Icon';
import { TextField } from '@ValenceUI/TextField';
import { BOOK_STANDING_NOTE_MOST } from '@ValenceContracts/schemas/BookStanding';
import type { PutAsideDialogProps } from './PutAsideDialog.types';
import { say } from '@ValenceI18n/say';

/**
 * Asks before putting a book aside unfinished: a note, if any, of why or for when, kept with it.
 * The book keeps its place, leaves the rows of what is partway through and waits under Did not
 * finish until it is taken back up.
 *
 * @param title - The book.
 * @param isOpen - Whether it is open.
 * @param onClose - Closes it without putting the book aside.
 * @param onPutAside - Puts the book aside with the note written, or none.
 */
const PutAsideDialog = ({ title, isOpen, onClose, onPutAside }: PutAsideDialogProps) => {
  const [note, setNote] = useState('');

  useEffect(() => {
    if (isOpen) {
      setNote('');
    }
  }, [isOpen]);

  return (
    <Dialog
      label={say('screens.bookDialog.putAsideTitle', { title })}
      isOpen={isOpen}
      onClose={onClose}
    >
      <DialogTitle
        title={say('screens.bookDialog.putAsideTitle', { title })}
        detail={say('screens.bookDialog.putAsideDetail')}
      >
        <Button isIconOnly variant="ghost" label={say('common.close')} size="sm" onClick={onClose}>
          <Icon of={XIcon} size={16} />
        </Button>
      </DialogTitle>

      <DialogContent>
        <TextField
          label={say('screens.adminArea.titleDetails.note')}
          placeholder={say('screens.bookDialog.putAsideNoteExample')}
          value={note}
          onValueChange={(next) => {
            setNote(next.slice(0, BOOK_STANDING_NOTE_MOST));
          }}
          rows={3}
          hasFocusOnMount
        />
      </DialogContent>

      <DialogFooter
        dismiss={{ onChoose: onClose }}
        confirm={{
          label: say('screens.bookDialog.pauseForLater'),
          onChoose: () => {
            onPutAside(note.trim() === '' ? null : note.trim());
          },
        }}
      />
    </Dialog>
  );
};

PutAsideDialog.displayName = 'PutAsideDialog';

export { PutAsideDialog };
