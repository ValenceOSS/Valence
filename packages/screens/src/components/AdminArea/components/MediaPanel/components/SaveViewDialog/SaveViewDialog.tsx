import { useState } from "react";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import type { SaveViewDialogProps } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/SaveViewDialog/SaveViewDialog.types";
import { t } from "@ValenceI18n/t";

/**
 * Asks what to call the view of Media's list being saved: the library's filters, search and order
 * as they stand.
 *
 * @param isOpen - Whether it is open.
 * @param onClose - Closes it.
 * @param onSave - Told the name to save the view under.
 */
const SaveViewDialog = ({ isOpen, onClose, onSave }: SaveViewDialogProps) => {
  const [name, setName] = useState("");
  const save = () => {
    if (name.trim() !== "") {
      onSave(name.trim().slice(0, 64));
      setName("");
    }
  };

  return (
    <Dialog
      label={t("screens.adminArea.savedViews.nameThisView")}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogHeader compact close closeLabel={t("common.close")}>
        <DialogTitle>{t("screens.adminArea.savedViews.nameThisView")}</DialogTitle>
        <DialogSubtitle>
          {t("screens.adminArea.savedViews.keptOnThisDeviceForThisLibrary")}
        </DialogSubtitle>
      </DialogHeader>
      <DialogContent>
        <Field label={t("common.name")}>
          <Input value={name} onValueChange={setName} />
        </Field>
      </DialogContent>
      <DialogFooter
        dismiss={{ label: t("common.cancel"), onChoose: onClose }}
        confirm={{
          label: t("screens.adminArea.savedViews.saveView"),
          onChoose: save,
          disabled: name.trim() === "",
        }}
      />
    </Dialog>
  );
};

SaveViewDialog.displayName = "SaveViewDialog";

export { SaveViewDialog };
