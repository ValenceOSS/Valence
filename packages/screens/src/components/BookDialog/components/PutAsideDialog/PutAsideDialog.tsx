import { useEffect, useState } from "react";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { TextArea } from "@ValenceLabs/core/components/TextArea/TextArea";
import { BOOK_STANDING_NOTE_MOST } from "@ValenceContracts/schemas/BookStanding";
import type { PutAsideDialogProps } from "@ValenceScreens/components/BookDialog/components/PutAsideDialog/PutAsideDialog.types";
import { t } from "@ValenceI18n/t";

/**
 * Asks before putting a book aside unfinished: a note, if any, of why or for when, kept with it.
 * The book keeps its place, leaves the rows of what is partway through and waits under Did not
 * finish until it is taken back up.
 *
 * @param title - The book.
 * @param isOpen - Whether it is open.
 * @param onClose - Closes it without putting the book aside.
 * @param onPutAside - Puts the book aside with the note written, or none.
 */
const PutAsideDialog = ({ title, isOpen, onClose, onPutAside }: PutAsideDialogProps) => {
  const [note, setNote] = useState("");

  useEffect(() => {
    if (isOpen) {
      setNote("");
    }
  }, [isOpen]);

  return (
    <Dialog
      label={t("screens.bookDialog.putAsideTitle", { title })}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogHeader compact>
        <DialogTitle>{t("screens.bookDialog.putAsideTitle", { title })}</DialogTitle>
        <DialogSubtitle>{t("screens.bookDialog.putAsideDetail")}</DialogSubtitle>
      </DialogHeader>

      <DialogContent>
        <Field label={t("screens.adminArea.titleDetails.note")}>
          <TextArea
            placeholder={t("screens.bookDialog.putAsideNoteExample")}
            value={note}
            onChange={(event) => {
              setNote(event.target.value.slice(0, BOOK_STANDING_NOTE_MOST));
            }}
            rows={3}
            autoFocus
          />
        </Field>
      </DialogContent>

      <DialogFooter
        dismiss={{ label: t("common.cancel"), onChoose: onClose }}
        confirm={{
          label: t("screens.bookDialog.pauseForLater"),
          onChoose: () => {
            onPutAside(note.trim() === "" ? null : note.trim());
          },
        }}
      />
    </Dialog>
  );
};

PutAsideDialog.displayName = "PutAsideDialog";

export { PutAsideDialog };
