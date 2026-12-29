import { useEffect } from 'react';
import { worked } from '@ValenceLabs/core/components/Toast/worked';
import { useQueryClient } from '@tanstack/react-query';
import { useZodForm } from '@ValenceClient/forms/useZodForm';
import { leaveOut } from '@ValenceClient/library/leaveOut';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { Form } from '@ValenceLabs/core/components/Form/Form';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogContent } from '@ValenceLabs/core/components/DialogContent/DialogContent';
import { DialogFooter } from '@ValenceLabs/core/components/DialogFooter/DialogFooter';
import { DialogHeader } from '@ValenceLabs/core/components/DialogHeader/DialogHeader';
import { DialogSubtitle } from '@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle';
import { DialogTitle } from '@ValenceLabs/core/components/DialogTitle/DialogTitle';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { failureOfThrown } from '@ValenceScreens/admin/failureOf';
import { pathInLibrary } from '@ValenceScreens/components/AdminArea/pathInLibrary';
import { LeaveOutFormSchema } from './LeaveOutFormSchema';
import type { LeaveOutDialogProps } from './LeaveOutDialog.types';
import { say } from '@ValenceI18n/say';

/**
 * Asks before leaving a file or folder out of a library, and why, so its scans pass over it and
 * what was found there goes at the next one. Says plainly that nothing is deleted from the disk and
 * where to bring it back, since leaving something out reads as close to deleting it.
 *
 * @param target - What is to be left out, or null while nothing is.
 * @param onClose - Told when it is dismissed, or once it is done.
 */
const LeaveOutDialog = ({ target, onClose }: LeaveOutDialogProps) => {
  const cache = useQueryClient();
  const form = useZodForm(LeaveOutFormSchema, { note: '' }, async (answers) => {
    if (target === null) {
      return null;
    }

    const failure = await failureOfThrown(() =>
      leaveOut(target.libraryId, target.path, answers.note),
    );

    if (failure !== null) {
      return failure;
    }

    worked(say('screens.adminArea.leaveOutDialog.nameIsLeftOut', { name: target.name }));
    await cache.invalidateQueries({ queryKey: libraryQueries.leftOut(target.libraryId).queryKey });
    onClose();

    return null;
  });
  const { reset } = form;
  const title =
    target === null
      ? say('common.leaveOutOfTheLibrary')
      : say('screens.adminArea.leaveOutDialog.leaveNameOut', { name: target.name });

  useEffect(() => {
    reset({ note: '' });
  }, [target, reset]);

  return (
    <Dialog
      label={title}
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogHeader compact close closeLabel={say('common.close')}>
        <DialogTitle>{title}</DialogTitle>
        <DialogSubtitle>
          {target === null ? '' : pathInLibrary(target.path, target.libraryPath)}
        </DialogSubtitle>
      </DialogHeader>

      <Form
        aria-label={title}
        onSubmit={form.submit}
        noValidate
        className="flex min-h-0 max-w-none flex-1 flex-col"
      >
        <DialogContent>
          <div className="flex flex-col gap-4">
            <p className="text-sm leading-relaxed text-muted">
              {target?.isFolder === true
                ? say('screens.adminArea.leaveOutDialog.scansPassOverThisFolder')
                : say('screens.adminArea.leaveOutDialog.scansPassOverThisFile')}
            </p>

            <Field
              label={say('common.why')}
              description={say('screens.adminArea.leaveOutDialog.shownBesideItInThe')}
              error={form.text('note').error}
            >
              <Input
                placeholder={say('screens.adminArea.leaveOutDialog.breaksUpAnHourIn')}
                {...form.text('note')}
              />
            </Field>
          </div>
        </DialogContent>

        <DialogFooter
          note={form.problem ?? undefined}
          dismiss={{ label: say('common.cancel'), onChoose: onClose }}
          confirm={{
            label: say('screens.importWizard.librariesStep.leaveItOut'),
            submit: true,
            loading: form.isSubmitting,
          }}
        />
      </Form>
    </Dialog>
  );
};

LeaveOutDialog.displayName = 'LeaveOutDialog';

export { LeaveOutDialog };
