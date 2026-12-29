import { useState } from 'react';
import { worked } from '@ValenceLabs/core/components/Toast/worked';
import { moveMedia } from '@ValenceClient/library/fetchLibrary';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogContent } from '@ValenceLabs/core/components/DialogContent/DialogContent';
import { DialogFooter } from '@ValenceLabs/core/components/DialogFooter/DialogFooter';
import { DialogHeader } from '@ValenceLabs/core/components/DialogHeader/DialogHeader';
import { DialogSubtitle } from '@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle';
import { DialogTitle } from '@ValenceLabs/core/components/DialogTitle/DialogTitle';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Select } from '@ValenceLabs/core/components/Select/Select';
import { SelectItem } from '@ValenceLabs/core/components/SelectItem/SelectItem';
import type { MoveToLibraryDialogProps } from './MoveToLibraryDialog.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

/**
 * Moves a film, a programme or one file into another library of films or shows, for something a
 * scan filed in the wrong one. The files move on the disk into the other library's folder, at the
 * same place under it, and Valence moves them with them rather than forgetting and finding them
 * again, so what everybody has watched of them stays; the other library then reads them again as
 * what it holds, a programme there and a film here.
 *
 * @param target - What to move, what it is called and the library it is in, or nothing while shut.
 * @param libraries - Every library, of which those of films or shows other than its own are offered,
 *   those of its own kind first, so the one chosen to begin with holds the same kind of thing.
 * @param onClose - Called when it is dismissed.
 * @param onMoved - Told the library they went to and the job reading them there, once they have.
 */
const MoveToLibraryDialog = ({ target, libraries, onClose, onMoved }: MoveToLibraryDialogProps) => {
  const kind = libraries.find((library) => library.id === target?.libraryId)?.kind;
  const offered = libraries
    .filter(
      (library) =>
        library.id !== target?.libraryId && (library.kind === 'movies' || library.kind === 'shows'),
    )
    .sort((one, other) => Number(other.kind === kind) - Number(one.kind === kind));
  const [chosen, setChosen] = useState<string | null>(null);
  const [isMoving, setIsMoving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const libraryId = offered.some((library) => library.id === chosen)
    ? (chosen ?? '')
    : (offered[0]?.id ?? '');
  const title =
    target === null
      ? say('screens.adminArea.moveToLibraryDialog.moveToAnotherLibrary')
      : say('screens.adminArea.moveToLibraryDialog.moveNameToAnotherLibrary', {
          name: target.name,
        });

  return (
    <Dialog
      label={title}
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) {
          setProblem(null);
          onClose();
        }
      }}
    >
      <DialogHeader compact close closeLabel={say('common.close')}>
        <DialogTitle>{title}</DialogTitle>
        <DialogSubtitle>
          {target === null ? '' : sayCount('common.count.files', target.items.length)}
        </DialogSubtitle>
      </DialogHeader>

      <DialogContent>
        <div className="flex flex-col gap-4">
          <p className="text-sm leading-relaxed text-muted">
            {say('screens.adminArea.moveToLibraryDialog.theFilesMoveIntoThatLibrary')}
          </p>

          {offered.length === 0 ? (
            <p className="text-sm text-muted">
              {say('screens.adminArea.moveToLibraryDialog.thereIsNoOtherLibrary')}
            </p>
          ) : (
            <Field label={say('common.whichLibrary')}>
              <Select
                value={libraryId}
                onValueChange={(id) => {
                  if (id !== null) {
                    setChosen(id);
                  }
                }}
              >
                {offered
                  .map((library) => ({ id: library.id, label: library.name }))
                  .map((option) => (
                    <SelectItem key={option.id} value={option.id}>
                      {option.label}
                    </SelectItem>
                  ))}
              </Select>
            </Field>
          )}
        </div>
      </DialogContent>

      <DialogFooter
        note={problem ?? undefined}
        dismiss={{ label: say('common.cancel'), onChoose: onClose }}
        confirm={{
          label: say('common.move'),
          disabled: target === null || libraryId === '',
          loading: isMoving,
          onChoose: () => {
            if (target === null || libraryId === '') {
              return;
            }

            setIsMoving(true);
            setProblem(null);

            void moveMedia(
              target.items.map((item) => item.id),
              libraryId,
            )
              .then((moved) => {
                if ('problem' in moved) {
                  setProblem(moved.problem);

                  return;
                }

                worked(
                  say('screens.adminArea.moveToLibraryDialog.nameMovedToLibrary', {
                    name: target.name,
                    library: offered.find((library) => library.id === libraryId)?.name ?? '',
                  }),
                );
                onMoved(libraryId, moved.jobId);
              })
              .finally(() => {
                setIsMoving(false);
              });
          },
        }}
      />
    </Dialog>
  );
};

MoveToLibraryDialog.displayName = 'MoveToLibraryDialog';

export { MoveToLibraryDialog };
