import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { ArrImportStep } from "@ValenceScreens/components/ImportWizard/components/ArrImportStep/ArrImportStep";
import type { ArrImportDialogProps } from "@ValenceScreens/components/AdminArea/components/ArrAppsPanel/components/ArrImportDialog/ArrImportDialog.types";
import { t } from "@ValenceI18n/t";

/**
 * Bringing a Radarr, Sonarr, Lidarr, Prowlarr and Overseerr or Jellyseerr setup in from the admin's
 * requests area, at any time after setup: the same step the import wizard shows, in a dialog that
 * closes once it is done.
 *
 * @param isOpen - Whether the dialog is showing.
 * @param onClose - Called when it is dismissed or the import is done.
 */
const ArrImportDialog = ({ isOpen, onClose }: ArrImportDialogProps) => {
  const title = t("screens.adminArea.arrAppsPanel.bringInASetup");

  return (
    <Dialog
      label={title}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      size="stage"
    >
      <DialogHeader compact close closeLabel={t("common.close")}>
        <DialogTitle>{title}</DialogTitle>
        <DialogSubtitle>{t("screens.adminArea.arrAppsPanel.bringInASetupDetail")}</DialogSubtitle>
      </DialogHeader>
      <DialogContent>{isOpen ? <ArrImportStep onDone={onClose} /> : null}</DialogContent>
    </Dialog>
  );
};

ArrImportDialog.displayName = "ArrImportDialog";

export { ArrImportDialog };
