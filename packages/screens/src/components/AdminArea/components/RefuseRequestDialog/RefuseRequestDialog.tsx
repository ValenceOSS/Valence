import { nameOfAskerFor } from '@ValenceClient/requests/nameOfAskerFor';
import { notify } from '@ValenceUI/notify';
import { useZodForm } from '@ValenceClient/forms/useZodForm';
import { Form } from '@ValenceUI/Form';
import { RefuseFormSchema } from './RefuseFormSchema';
import { DialogCompanion } from '@ValenceUI/DialogCompanion';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { TextField } from '@ValenceUI/TextField';
import { refuseMediaRequest } from '@ValenceClient/requests/fetchMediaRequests';
import type { RefuseRequestDialogProps } from './RefuseRequestDialog.types';
import { t } from '@ValenceI18n/t';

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
    ? t('screens.adminArea.refuseRequestDialog.refuseCountRequests', { count: howMany })
    : request === null
      ? t('screens.adminArea.refuseRequestDialog.refuseThisRequest')
      : t('screens.adminArea.refuseRequestDialog.refuseTitle', { title: request.title });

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
      return refusal?.message ?? t('screens.adminArea.refuseRequestDialog.itCouldNotBeRefused');
    }

    notify.worked(
      t('screens.adminArea.refuseRequestDialog.refusedTitle', { title: request.title }),
    );
    reset({ reason: '' });
    onRefused(value);
    onClose();

    return null;
  });

  return (
    <DialogCompanion label={title} isOpen={request !== null} onClose={onClose}>
      <DialogTitle
        size="compact"
        title={title}
        detail={t('screens.adminArea.refuseRequestDialog.nothingIsFetchedForItIt')}
      />

      <Form label={title} onSubmit={form.submit} isDialog>
        <DialogContent>
          <TextField
            label={t('common.why')}
            {...form.text('reason')}
            placeholder={t('screens.adminArea.refuseRequestDialog.optional')}
            description={
              isMany
                ? t('screens.adminArea.refuseRequestDialog.shownToEverybodyWhoRequestedOne')
                : request === null
                  ? t('screens.adminArea.refuseRequestDialog.shownToWhoeverAsked')
                  : t('screens.adminArea.refuseRequestDialog.shownToName', {
                      name: nameOfAskerFor(request.requestedBy, null),
                    })
            }
          />
        </DialogContent>

        <DialogFooter
          note={form.problem}
          dismiss={{ onChoose: onClose }}
          confirm={{
            label: t('common.refuse'),
            isSubmit: true,
            isLoading: form.isSubmitting,
            isDestructive: true,
          }}
        />
      </Form>
    </DialogCompanion>
  );
};

RefuseRequestDialog.displayName = 'RefuseRequestDialog';

export { RefuseRequestDialog };
