import { useEffect, useState } from 'react';
import { DialogCompanion } from '@ValenceUI/DialogCompanion';
import { Form } from '@ValenceUI/Form';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { TextField } from '@ValenceUI/TextField';
import type { NameDialogProps } from './NameDialog.types';
import { say } from '@ValenceI18n/say';

/**
 * Asks what something should be called — a profile being renamed, a playlist folder being made or
 * renamed — keeping the name to what fits.
 *
 * @param title - What the dialog is for.
 * @param initialName - What it is called now, or starts as.
 * @param longest - How many characters a name may run to.
 * @param isOpen - Whether it is shown.
 * @param onClose - Told to put it away.
 * @param onSave - Told the new name, answering whether it was kept.
 */
const NameDialog = ({ title, initialName, longest, isOpen, onClose, onSave }: NameDialogProps) => {
  const [name, setName] = useState(initialName);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setName(initialName);
    }
  }, [isOpen, initialName]);

  const wanted = name.trim();

  return (
    <DialogCompanion label={title} isOpen={isOpen} onClose={onClose}>
      <DialogTitle size="compact" title={title} />

      <Form
        label={title}
        isDialog
        onSubmit={(event) => {
          event.preventDefault();

          if (wanted === '' || wanted.length > longest) {
            return;
          }

          setIsSaving(true);
          void onSave(wanted).then((isKept) => {
            setIsSaving(false);

            if (isKept) {
              onClose();
            }
          });
        }}
      >
        <DialogContent>
          <TextField
            label={say('common.name')}
            value={name}
            onValueChange={setName}
            autoComplete="off"
            hasFocusOnMount
          />
        </DialogContent>

        <DialogFooter
          dismiss={{ label: say('common.cancel'), onChoose: onClose }}
          confirm={{
            label: say('common.save'),
            isSubmit: true,
            isLoading: isSaving,
            isDisabled: wanted === '' || wanted.length > longest,
          }}
        />
      </Form>
    </DialogCompanion>
  );
};

NameDialog.displayName = 'NameDialog';

export { NameDialog };
