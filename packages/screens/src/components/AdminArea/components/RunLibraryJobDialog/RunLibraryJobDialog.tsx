import { sayAgain } from '@ValenceI18n/sayAgain';
import { useState } from 'react';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogContent } from '@ValenceLabs/core/components/DialogContent/DialogContent';
import { DialogFooter } from '@ValenceLabs/core/components/DialogFooter/DialogFooter';
import { DialogHeader } from '@ValenceLabs/core/components/DialogHeader/DialogHeader';
import { DialogSubtitle } from '@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle';
import { DialogTitle } from '@ValenceLabs/core/components/DialogTitle/DialogTitle';
import { LibraryPicker } from '@ValenceScreens/components/AdminArea/components/LibraryPicker/LibraryPicker';
import type { RunLibraryJobDialogProps } from './RunLibraryJobDialog.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

/**
 * Asks which libraries a library job should run against before it starts, every one of them ticked
 * to begin with, so running it on all of them is still one press. A job that deletes something says
 * so, and its button says what it is about to do.
 *
 * @param definition - The job to run, or null while the dialog is shut.
 * @param libraries - The libraries it can run against.
 * @param onClose - Called when it is dismissed.
 * @param onRun - Called with the job and the ids of the libraries chosen.
 */
const RunLibraryJobDialog = ({
  definition,
  libraries,
  onClose,
  onRun,
}: RunLibraryJobDialogProps) => {
  const [chosen, setChosen] = useState<ReadonlySet<string>>(
    () => new Set(libraries.map((library) => library.id)),
  );
  const [openedFor, setOpenedFor] = useState<string | null>(null);
  const kind = definition?.kind ?? null;

  if (kind !== openedFor) {
    setOpenedFor(kind);
    setChosen(new Set(libraries.map((library) => library.id)));
  }

  const picked = libraries.filter((library) => chosen.has(library.id)).map((library) => library.id);

  return (
    <Dialog
      label={
        definition === null
          ? say('screens.adminArea.runLibraryJobDialog.runThisJob')
          : say('common.runLabel', { label: sayAgain(definition.label) })
      }
      open={definition !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      {definition === null ? null : (
        <>
          <DialogHeader close closeLabel={say('common.close')}>
            <DialogTitle>
              {definition.destructive
                ? say('screens.adminArea.runLibraryJobDialog.actionQuestion', {
                    action: sayAgain(definition.label),
                  })
                : sayAgain(definition.label)}
            </DialogTitle>
            <DialogSubtitle>
              {definition.destructive
                ? say('common.descriptionThisCannotBeUndone', {
                    description: sayAgain(definition.description),
                  })
                : sayAgain(definition.description)}
            </DialogSubtitle>
          </DialogHeader>

          <DialogContent>
            <LibraryPicker libraries={libraries} chosen={chosen} onChange={setChosen} />
          </DialogContent>

          <DialogFooter
            dismiss={{ label: say('common.cancel'), onChoose: onClose }}
            confirm={{
              label:
                picked.length === libraries.length
                  ? definition.destructive
                    ? say('screens.adminArea.runLibraryJobDialog.actionOnEveryLibrary', {
                        action: sayAgain(definition.label),
                      })
                    : say('screens.adminArea.runLibraryJobDialog.runOnEveryLibrary')
                  : definition.destructive
                    ? sayCount(
                        'screens.adminArea.runLibraryJobDialog.actionOnCountLibraries',
                        picked.length,
                        {
                          action: sayAgain(definition.label),
                        },
                      )
                    : sayCount(
                        'screens.adminArea.runLibraryJobDialog.runOnCountLibraries',
                        picked.length,
                      ),
              onChoose: () => {
                onRun(definition.kind, picked);
              },
              disabled: picked.length === 0,
              destructive: definition.destructive,
            }}
          />
        </>
      )}
    </Dialog>
  );
};

RunLibraryJobDialog.displayName = 'RunLibraryJobDialog';

export { RunLibraryJobDialog };
