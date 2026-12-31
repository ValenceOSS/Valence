import { t } from "@ValenceI18n/t";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { ReleaseSearchPanel } from "@ValenceScreens/components/AdminArea/components/ReleaseSearchPanel/ReleaseSearchPanel";
import type { ReleaseSearchDialogProps } from "@ValenceScreens/components/AdminArea/components/ReleaseSearchDialog/ReleaseSearchDialog.types";

/**
 * Searching the indexers by hand, in a dialog: for something no catalogue knows, to see how one
 * indexer answers, or to see how a profile ranks what is found.
 *
 * @param title - What the dialog is for, or nothing while it is closed.
 * @param detail - A line under its title saying more.
 * @param onClose - Told when it was dismissed.
 * @param indexerIds - The indexers searched, where not every one.
 * @param profileId - The profile to judge against from the start.
 * @param query - What to search for from the start.
 */
const ReleaseSearchDialog = ({
  title,
  detail,
  onClose,
  indexerIds,
  profileId,
  query,
}: ReleaseSearchDialogProps) => (
  <Dialog
    label={title ?? ""}
    open={title !== null}
    onOpenChange={(open) => {
      if (!open) {
        onClose();
      }
    }}
    size="stage"
  >
    <DialogHeader compact close closeLabel={t("common.close")}>
      <DialogTitle>{title ?? ""}</DialogTitle>
      <DialogSubtitle>{detail}</DialogSubtitle>
    </DialogHeader>

    <DialogContent>
      <div className="flex min-h-0 flex-1 flex-col">
        {title === null ? null : (
          <ReleaseSearchPanel
            {...(indexerIds === undefined ? {} : { indexerIds })}
            {...(profileId === undefined ? {} : { profileId })}
            {...(query === undefined ? {} : { query })}
          />
        )}
      </div>
    </DialogContent>
  </Dialog>
);

ReleaseSearchDialog.displayName = "ReleaseSearchDialog";

export { ReleaseSearchDialog };
