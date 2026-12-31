import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { FolderBrowser } from "@ValenceScreens/components/AdminArea/components/FolderBrowser/FolderBrowser";
import type { MoveEntryDialogProps } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/components/MoveEntryDialog/MoveEntryDialog.types";
import { t } from "@ValenceI18n/t";

/**
 * Chooses the folder to move a file or folder, or several, into, with the same folder browser a library's folder
 * is chosen with, opened on the folder it is in now. The server refuses a folder outside every
 * library, so the browser can be walked freely.
 *
 * @param name - What is being moved, one thing or how many, or nothing while the dialog is shut.
 * @param start - The folder to open on.
 * @param onClose - Called when it is dismissed.
 * @param onMove - Told the folder chosen.
 */
const MoveEntryDialog = ({ name, start, onClose, onMove }: MoveEntryDialogProps) => (
  <Dialog
    label={t("common.move")}
    open={name !== null}
    onOpenChange={(open) => {
      if (!open) {
        onClose();
      }
    }}
  >
    <DialogHeader compact close closeLabel={t("common.close")}>
      <DialogTitle>
        {name === null
          ? t("screens.filesPanel.moveEntryDialog.moveThis")
          : t("screens.filesPanel.moveEntryDialog.moveName", { name })}
      </DialogTitle>
      <DialogSubtitle>
        {t("screens.filesPanel.moveEntryDialog.chooseTheFolderToPutIt")}
      </DialogSubtitle>
    </DialogHeader>

    <DialogContent>
      <FolderBrowser start={start} onChoose={onMove} onCancel={onClose} />
    </DialogContent>
  </Dialog>
);

MoveEntryDialog.displayName = "MoveEntryDialog";

export { MoveEntryDialog };
