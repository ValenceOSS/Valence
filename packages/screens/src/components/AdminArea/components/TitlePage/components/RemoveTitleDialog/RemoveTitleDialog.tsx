import { useState } from 'react';
import { Checkbox } from '@ValenceLabs/core/components/Checkbox/Checkbox';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogContent } from '@ValenceLabs/core/components/DialogContent/DialogContent';
import { DialogFooter } from '@ValenceLabs/core/components/DialogFooter/DialogFooter';
import { DialogHeader } from '@ValenceLabs/core/components/DialogHeader/DialogHeader';
import { DialogTitle } from '@ValenceLabs/core/components/DialogTitle/DialogTitle';
import type { RemoveTitleDialogProps } from './RemoveTitleDialog.types';
import { say } from '@ValenceI18n/say';

/**
 * Asks before a title's request is removed, which stops whatever it is downloading, and whether
 * the files it added to the library go too — unticked to start with, as Sonarr has it, since
 * those files may be all there is.
 *
 * @param title - The title, or nothing while the dialog is closed.
 * @param isRemoving - Whether it is being removed.
 * @param onClose - Told when it was dismissed.
 * @param onRemove - Told to remove it, and whether its files go too.
 */
const RemoveTitleDialog = ({ title, isRemoving, onClose, onRemove }: RemoveTitleDialogProps) => {
  const [isDeletingFiles, setIsDeletingFiles] = useState(false);
  const [shownFor, setShownFor] = useState(title);

  if (shownFor !== title) {
    setShownFor(title);
    setIsDeletingFiles(false);
  }

  const heading =
    title === null
      ? say('screens.adminArea.titlePage.removeTitleDialog.removeThisRequest')
      : say('common.removeName', { name: title });

  return (
    <Dialog
      label={heading}
      open={title !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      className="sm:w-[min(28rem,92vw)]"
    >
      <DialogHeader close closeLabel={say('common.close')}>
        <DialogTitle>{heading}</DialogTitle>
      </DialogHeader>

      <DialogContent>
        <div className="flex flex-col gap-3">
          <p className="font-body text-sm text-muted">
            {say('screens.adminArea.titlePage.removeTitleDialog.itStopsDownloadingAndNothing')}
          </p>

          <Checkbox
            label={say('screens.adminArea.titlePage.removeTitleDialog.deleteTheFilesItAdded')}
            description={say(
              'screens.adminArea.titlePage.removeTitleDialog.onlyFilesValenceFiledFor',
            )}
            checked={isDeletingFiles}
            onCheckedChange={setIsDeletingFiles}
          />
        </div>
      </DialogContent>

      <DialogFooter
        dismiss={{ label: say('common.cancel'), onChoose: onClose }}
        confirm={{
          label: say('common.forget'),
          destructive: true,
          loading: isRemoving,
          onChoose: () => {
            onRemove(isDeletingFiles);
          },
        }}
      />
    </Dialog>
  );
};

RemoveTitleDialog.displayName = 'RemoveTitleDialog';

export { RemoveTitleDialog };
