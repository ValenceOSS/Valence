import { useState } from "react";
import { Checkbox } from "@ValenceLabs/core/components/Checkbox/Checkbox";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import type { RemoveDownloadDialogProps } from "@ValenceScreens/components/AdminArea/components/RemoveDownloadDialog/RemoveDownloadDialog.types";
import { t } from "@ValenceI18n/t";

/**
 * Asks before taking downloads out of their clients — one, or several ticked together — and whether
 * what they downloaded should go with them, which starts unticked, since a finished download may be
 * the only copy there is.
 *
 * @param downloads - The downloads to remove, or none while nothing is being removed.
 * @param keepsFinishedFiles - Whether their clients keep what they finished whatever they are told,
 *   as NZBGet does, so the choice would promise something it cannot do.
 * @param onClose - Told when it was dismissed without removing anything.
 * @param onConfirm - Told to remove it, and whether to delete what it downloaded.
 */
const RemoveDownloadDialog = ({
  downloads,
  keepsFinishedFiles = false,
  onClose,
  onConfirm,
}: RemoveDownloadDialogProps) => {
  const [deleteData, setDeleteData] = useState(false);
  const [shownFor, setShownFor] = useState(downloads);
  const [download] = downloads;
  const isOne = downloads.length === 1 && download !== undefined;

  if (shownFor !== downloads) {
    setShownFor(downloads);
    setDeleteData(false);
  }

  const title =
    download === undefined
      ? t("screens.adminArea.removeDownloadDialog.removeThisDownload")
      : isOne
        ? t("common.removeName", { name: download.title })
        : t("screens.adminArea.removeDownloadDialog.removeCountDownloads", {
            count: downloads.length,
          });

  return (
    <Dialog
      label={title}
      open={downloads.length > 0}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      className="sm:w-[min(28rem,92vw)]"
    >
      <DialogHeader close closeLabel={t("common.close")}>
        <DialogTitle>{title}</DialogTitle>
      </DialogHeader>

      <DialogContent>
        <div className="flex flex-col gap-3">
          <p className="font-body text-sm text-muted">
            {!isOne
              ? downloads.length > 1
                ? t("screens.adminArea.removeDownloadDialog.theyAreTakenOutOfTheirClients")
                : t("screens.adminArea.removeDownloadDialog.itIsTakenOutOfItsClient")
              : t("screens.adminArea.removeDownloadDialog.itIsTakenOutOfName", {
                  name: download.clientName,
                })}
          </p>

          {keepsFinishedFiles ? (
            <p className="font-body text-sm text-muted">
              {!isOne
                ? t("screens.adminArea.removeDownloadDialog.theClientKeepsWhatItHasFinished")
                : t("screens.adminArea.removeDownloadDialog.nameKeepsWhatItHasFinished", {
                    name: download.clientName,
                  })}
            </p>
          ) : (
            <Checkbox
              label={t("screens.adminArea.removeDownloadDialog.deleteWhatItDownloadedAsWell")}
              checked={deleteData}
              onCheckedChange={setDeleteData}
            />
          )}
        </div>
      </DialogContent>

      <DialogFooter
        dismiss={{ label: t("common.cancel"), onChoose: onClose }}
        confirm={{
          label: t("common.forget"),
          onChoose: () => {
            onConfirm(deleteData && !keepsFinishedFiles);
          },
        }}
      />
    </Dialog>
  );
};

RemoveDownloadDialog.displayName = "RemoveDownloadDialog";

export { RemoveDownloadDialog };
