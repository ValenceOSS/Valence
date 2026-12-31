import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bin as BinFilledIcon, Tape as TapeIcon } from "@keyline-icons/react/fill";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { EmptyState } from "@ValenceLabs/core/components/EmptyState/EmptyState";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { removeRendition } from "@ValenceClient/admin/fetchReencodes";
import { formatBytes } from "@ValenceCore/functions/formatBytes";
import { failureOfAnswer } from "@ValenceScreens/admin/failureOf";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { PanelCardAction } from "@ValenceScreens/components/PanelCardAction/PanelCardAction";
import type { KeptCopiesDialogProps } from "@ValenceScreens/components/AdminArea/components/KeptCopiesDialog/KeptCopiesDialog.types";
import { t } from "@ValenceI18n/t";

/**
 * The copies kept alongside one film or episode — whether an administrator kept one or
 * pre-transcoding made it — each with what it is, how much it takes and the file it is, and a way
 * to remove it, which deletes the file as well.
 *
 * @param subject - The item whose copies are shown, or nothing while none is.
 * @param onClose - Called to put it away.
 */
const KeptCopiesDialog = ({ subject, onClose }: KeptCopiesDialogProps) => {
  const cache = useQueryClient();
  const asked = useQuery(adminQueries.renditions(subject?.mediaId ?? null));
  const [removing, setRemoving] = useState<string | null>(null);
  const copies = asked.data ?? [];

  const remove = async (id: string) => {
    setRemoving(id);

    const isGone = await removeRendition(id);

    setRemoving(null);
    tellOutcome(
      t("screens.adminArea.keptCopiesDialog.removedTheCopy"),
      failureOfAnswer(isGone, t("screens.adminArea.keptCopiesDialog.thatCopyCouldNotBeRemoved")),
    );
    void cache.invalidateQueries({
      queryKey: adminQueries.renditions(subject?.mediaId ?? null).queryKey,
    });
    void cache.invalidateQueries({ queryKey: adminQueries.preTranscoding().queryKey });
  };

  const title =
    subject === null
      ? t("screens.adminArea.keptCopiesDialog.keptCopies")
      : t("screens.adminArea.keptCopiesDialog.copiesKeptOfName", { name: subject.name });

  return (
    <Dialog
      label={title}
      open={subject !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      className="sm:w-[min(36rem,92vw)]"
    >
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogSubtitle>
          {t("screens.adminArea.keptCopiesDialog.aDevicePlaysTheLargestCopy")}
        </DialogSubtitle>
      </DialogHeader>

      <DialogContent>
        {asked.isError ? (
          <p className="text-sm text-muted">
            {t("screens.adminArea.keptCopiesDialog.theCopiesCouldNotBeRead")}
          </p>
        ) : copies.length === 0 ? (
          <EmptyState
            size="compact"
            icon={TapeIcon}
            title={t("screens.adminArea.keptCopiesDialog.noCopiesAreKept")}
            detail={t("screens.adminArea.keptCopiesDialog.aCopyIsMadeByKeeping")}
          />
        ) : (
          <ul className="flex flex-col gap-2">
            {copies.map((copy) => (
              <li
                key={copy.id}
                className="flex items-center justify-between gap-4 rounded-lg border border-line bg-wash p-3"
              >
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-sm text-text">
                    {copy.label} · {formatBytes(copy.sizeBytes)}
                  </span>
                  <span className="truncate font-body text-xs text-muted">{copy.fileName}</span>
                </span>

                <PanelCardAction
                  icon={BinFilledIcon}
                  isLoading={removing === copy.id}
                  onClick={() => {
                    void remove(copy.id);
                  }}
                >
                  {t("common.forget")}
                </PanelCardAction>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>

      <DialogFooter dismiss={{ label: t("common.close"), onChoose: onClose }} />
    </Dialog>
  );
};

KeptCopiesDialog.displayName = "KeptCopiesDialog";

export { KeptCopiesDialog };
