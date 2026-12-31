import { useEffect } from "react";
import { useZodForm } from "@ValenceClient/forms/useZodForm";
import { Form } from "@ValenceLabs/core/components/Form/Form";
import { SessionMessageFormSchema } from "@ValenceScreens/components/AdminArea/components/SessionMessageDialog/SessionMessageFormSchema";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { SESSION_MESSAGE_MAX_LENGTH } from "@ValenceContracts/schemas/SessionMessage";
import type { SessionMessageDialogProps } from "@ValenceScreens/components/AdminArea/components/SessionMessageDialog/SessionMessageDialog.types";
import { t } from "@ValenceI18n/t";

/**
 * Where an operator types the line a viewer will read.
 *
 * The length is shown rather than enforced by truncation, because a sentence three words too long
 * should be shortened deliberately by the person writing it — silently losing its ending is how a
 * message comes out meaning something else.
 *
 * @param watcher - Who is going to read it, so the operator can see they picked the right screen.
 * @param isOpen - Whether the dialog is showing.
 * @param onSend - Called with the message to deliver.
 * @param onClose - Called when it is dismissed.
 * @returns The dialog.
 */
const SessionMessageDialog = ({ watcher, isOpen, onSend, onClose }: SessionMessageDialogProps) => {
  const form = useZodForm(SessionMessageFormSchema, { text: "" }, async (answers) => {
    await onSend(answers.text);
    onClose();

    return null;
  });

  const { reset } = form;

  useEffect(() => {
    if (isOpen) {
      reset({ text: "" });
    }
  }, [isOpen, reset]);

  const trimmed = form.values.text.trim();

  const { error, ...text } = form.text("text");

  return (
    <Dialog
      label={t("screens.adminArea.sessionMessageDialog.sendAMessage")}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogHeader close closeLabel={t("common.close")}>
        <DialogTitle>
          {t("screens.adminArea.sessionMessageDialog.messageWatcher", { watcher })}
        </DialogTitle>
      </DialogHeader>

      <Form
        aria-label={t("screens.adminArea.sessionMessageDialog.sendAMessage")}
        noValidate
        className="contents"
        onSubmit={form.submit}
      >
        <DialogContent>
          <Field
            label={t("screens.adminArea.sessionCard.message")}
            description={t(
              "screens.adminArea.sessionMessageDialog.lengthOfSESSIONMESSAGEMAXLENGTH",
              {
                length: trimmed.length.toString(),
                SESSION_MESSAGE_MAX_LENGTH: SESSION_MESSAGE_MAX_LENGTH.toString(),
              },
            )}
            {...(error === undefined ? {} : { error })}
          >
            <Input
              {...text}
              placeholder={t("screens.adminArea.sessionMessageDialog.restartingInFiveMinutes")}
              autoFocus
            />
          </Field>
        </DialogContent>

        <DialogFooter
          dismiss={{ label: t("common.cancel"), onChoose: onClose }}
          confirm={{
            label: t("screens.adminArea.sessionMessageDialog.send"),
            submit: true,
            loading: form.isSubmitting,
          }}
        />
      </Form>
    </Dialog>
  );
};

SessionMessageDialog.displayName = "SessionMessageDialog";

export { SessionMessageDialog };
