import { useZodForm } from "@ValenceClient/forms/useZodForm";
import { Form } from "@ValenceLabs/core/components/Form/Form";
import { NameEntryFormSchema } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/components/NameEntryDialog/NameEntryFormSchema";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import type { NameEntryDialogProps } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/components/NameEntryDialog/NameEntryDialog.types";
import { t } from "@ValenceI18n/t";

/**
 * Asks for one name — for something being renamed, or a folder being made — and keeps asking, with
 * the server's words under the field, where the name would not do.
 *
 * @param isOpen - Whether it is showing.
 * @param title - What it is asking for.
 * @param initialName - The name it starts with, such as the one being changed.
 * @param confirmLabel - What the confirming button says.
 * @param onClose - Called when it is dismissed.
 * @param onName - Told the name, answering why it would not do, or nothing where it did.
 */
const NameEntryDialog = ({
  isOpen,
  title,
  initialName,
  confirmLabel,
  onClose,
  onName,
}: NameEntryDialogProps) => {
  const form = useZodForm(NameEntryFormSchema, { name: initialName }, (answers) =>
    onName(answers.name),
  );
  const isUnchanged = form.values.name.trim() === initialName;

  return (
    <Dialog
      label={title}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogHeader close closeLabel={t("common.close")}>
        <DialogTitle>{title}</DialogTitle>
      </DialogHeader>

      <Form
        aria-label={title}
        onSubmit={form.submit}
        noValidate
        className="flex min-h-0 max-w-none flex-1 flex-col"
      >
        <DialogContent>
          <Field label={t("common.name")} error={form.problem ?? form.text("name").error}>
            <Input {...form.text("name")} autoFocus />
          </Field>
        </DialogContent>

        <DialogFooter
          dismiss={{ label: t("common.cancel"), onChoose: onClose }}
          confirm={{
            label: confirmLabel,
            submit: true,
            loading: form.isSubmitting,
            disabled: isUnchanged,
          }}
        />
      </Form>
    </Dialog>
  );
};

NameEntryDialog.displayName = "NameEntryDialog";

export { NameEntryDialog };
