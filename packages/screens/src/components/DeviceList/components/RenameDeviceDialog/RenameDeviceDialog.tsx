import { useEffect } from "react";
import { z } from "zod";
import { useZodForm } from "@ValenceClient/forms/useZodForm";
import { DEVICE_WORDS_LONGEST } from "@ValenceContracts/schemas/DeviceIdentity";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Form } from "@ValenceLabs/core/components/Form/Form";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import type { RenameDeviceDialogProps } from "@ValenceScreens/components/DeviceList/components/RenameDeviceDialog/RenameDeviceDialog.types";
import { t } from "@ValenceI18n/t";

const RenameSchema = z.object({ name: z.string().trim().max(DEVICE_WORDS_LONGEST) });

/**
 * Where somebody gives one of their devices a name of their own, so a list of two iPhones or three
 * browsers says which is which. Emptying the field gives the device back the name Valence gave it,
 * and the field says what that name is so nobody has to guess.
 *
 * @param ownName - What Valence calls the device, such as "iPhone 17 Pro Max".
 * @param renamed - What its owner already renamed it to, where they did.
 * @param isOpen - Whether the dialog is showing.
 * @param onRename - Called with the new name, or nothing to go back to its own.
 * @param onClose - Called when it is dismissed.
 * @returns The dialog.
 */
const RenameDeviceDialog = ({
  ownName,
  renamed,
  isOpen,
  onRename,
  onClose,
}: RenameDeviceDialogProps) => {
  const form = useZodForm(RenameSchema, { name: renamed ?? "" }, async ({ name }) => {
    await onRename(name === "" ? null : name);
    onClose();

    return null;
  });

  const { reset } = form;

  useEffect(() => {
    if (isOpen) {
      reset({ name: renamed ?? "" });
    }
  }, [isOpen, renamed, reset]);

  const { error, ...name } = form.text("name");

  return (
    <Dialog
      label={t("screens.accountArea.deviceList.renameThisDevice")}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogHeader closeLabel={t("common.close")}>
        <DialogTitle>{t("screens.accountArea.deviceList.renameThisDevice")}</DialogTitle>
      </DialogHeader>

      <Form
        aria-label={t("screens.accountArea.deviceList.renameThisDevice")}
        noValidate
        className="contents"
        onSubmit={form.submit}
      >
        <DialogContent>
          <Field
            label={t("common.name")}
            description={t("screens.accountArea.deviceList.leaveItEmptyToGoBack", {
              name: ownName,
            })}
            {...(error === undefined ? {} : { error })}
          >
            <Input {...name} placeholder={ownName} autoFocus />
          </Field>
        </DialogContent>

        <DialogFooter
          dismiss={{ label: t("common.cancel"), onChoose: onClose }}
          confirm={{ label: t("common.save"), submit: true, loading: form.isSubmitting }}
        />
      </Form>
    </Dialog>
  );
};

RenameDeviceDialog.displayName = "RenameDeviceDialog";

export { RenameDeviceDialog };
