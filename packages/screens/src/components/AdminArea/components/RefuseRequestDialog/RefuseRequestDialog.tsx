import { nameOfAskerFor } from '@ValenceClient/requests/nameOfAskerFor';
import { worked } from '@ValenceLabs/core/components/Toast/worked';
import { useZodForm } from '@ValenceClient/forms/useZodForm';
import { Form } from '@ValenceLabs/core/components/Form/Form';
import { RefuseFormSchema } from './RefuseFormSchema';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogContent } from '@ValenceLabs/core/components/DialogContent/DialogContent';
import { DialogFooter } from '@ValenceLabs/core/components/DialogFooter/DialogFooter';
import { DialogHeader } from '@ValenceLabs/core/components/DialogHeader/DialogHeader';
import { DialogSubtitle } from '@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle';
import { DialogTitle } from '@ValenceLabs/core/components/DialogTitle/DialogTitle';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { refuseMediaRequest } from '@ValenceClient/requests/fetchMediaRequests';
import type { RefuseRequestDialogProps } from './RefuseRequestDialog.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

/**
 * Refuses a request, with a reason for whoever asked where there is one worth giving. Several
 * chosen at once are refused together, with the one reason between them, which is the only reason
 * worth typing when the answer to all of them is the same.
 *
 * @param request - The request, or nothing while the dialog is closed.
 * @param howMany - How many are being refused, where more than this one were chosen.
 * @param onClose - Called when it is dismissed.
 * @param onRefused - Told the request once it is refused.
 * @param onRefuseMany - Told the reason instead, where more than one was chosen.
 */
const RefuseRequestDialog = ({
  request,
  howMany = 1,
  onClose,
  onRefused,
  onRefuseMany,
}: RefuseRequestDialogProps) => {
  const isMany = howMany > 1 && onRefuseMany !== undefined;
  const title = isMany
    ? sayCount('screens.adminArea.refuseRequestDialog.refuseCountRequests', howMany)
    : request === null
      ? say('screens.adminArea.refuseRequestDialog.refuseThisRequest')
      : say('screens.adminArea.refuseRequestDialog.refuseTitle', { title: request.title });

  const form = useZodForm(RefuseFormSchema, { reason: '' }, async (answers, { reset }) => {
    if (request === null) {
      return null;
    }

    if (isMany) {
      reset({ reason: '' });
      onRefuseMany(answers.reason);

      return null;
    }

    const { value, refusal } = await refuseMediaRequest(request.id, answers.reason);

    if (value === null) {
      return refusal?.message ?? say('screens.adminArea.refuseRequestDialog.itCouldNotBeRefused');
    }

    worked(say('screens.adminArea.refuseRequestDialog.refusedTitle', { title: request.title }));
    reset({ reason: '' });
    onRefused(value);
    onClose();

    return null;
  });

  return (
    <Dialog
      label={title}
      open={request !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogHeader compact close closeLabel={say('common.close')}>
        <DialogTitle>{title}</DialogTitle>
        <DialogSubtitle>
          {say('screens.adminArea.refuseRequestDialog.nothingIsFetchedForItIt')}
        </DialogSubtitle>
      </DialogHeader>

      <Form
        aria-label={title}
        onSubmit={form.submit}
        noValidate
        className="flex min-h-0 max-w-none flex-1 flex-col"
      >
        <DialogContent>
          <Field
            label={say('common.why')}
            description={
              isMany
                ? say('screens.adminArea.refuseRequestDialog.shownToEverybodyWhoRequestedOne')
                : request === null
                  ? say('screens.adminArea.refuseRequestDialog.shownToWhoeverAsked')
                  : say('screens.adminArea.refuseRequestDialog.shownToName', {
                      name: nameOfAskerFor(request.requestedBy, null),
                    })
            }
            error={form.text('reason').error}
          >
            <Input
              {...form.text('reason')}
              placeholder={say('screens.adminArea.refuseRequestDialog.optional')}
            />
          </Field>
        </DialogContent>

        <DialogFooter
          note={form.problem ?? undefined}
          dismiss={{ label: say('common.cancel'), onChoose: onClose }}
          confirm={{
            label: say('common.refuse'),
            submit: true,
            loading: form.isSubmitting,
            destructive: true,
          }}
        />
      </Form>
    </Dialog>
  );
};

RefuseRequestDialog.displayName = 'RefuseRequestDialog';

export { RefuseRequestDialog };
