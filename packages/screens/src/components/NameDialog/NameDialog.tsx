import { useEffect, useState } from "react";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Form } from "@ValenceLabs/core/components/Form/Form";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import type { NameDialogProps } from "@ValenceScreens/components/NameDialog/NameDialog.types";
import { t } from "@ValenceI18n/t";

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
    <Dialog
      label={title}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogHeader compact closeLabel={t("common.close")}>
        <DialogTitle>{title}</DialogTitle>
      </DialogHeader>

      <Form
        aria-label={title}
        noValidate
        className="contents"
        onSubmit={(event) => {
          event.preventDefault();

          if (wanted === "" || wanted.length > longest) {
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
          <Field label={t("common.name")}>
            <Input
              value={name}
              onValueChange={(next) => {
                setName(next);
              }}
              autoComplete="off"
              autoFocus
            />
          </Field>
        </DialogContent>

        <DialogFooter
          dismiss={{ label: t("common.cancel"), onChoose: onClose }}
          confirm={{
            label: t("common.save"),
            submit: true,
            loading: isSaving,
            disabled: wanted === "" || wanted.length > longest,
          }}
        />
      </Form>
    </Dialog>
  );
};

NameDialog.displayName = "NameDialog";

export { NameDialog };
