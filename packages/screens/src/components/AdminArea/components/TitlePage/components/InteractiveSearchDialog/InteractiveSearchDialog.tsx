import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { RequestReleasesTab } from "@ValenceScreens/components/AdminArea/components/TitlePage/components/RequestReleasesTab/RequestReleasesTab";
import { MagnetForm } from "@ValenceScreens/components/AdminArea/components/TitlePage/components/MagnetForm/MagnetForm";
import { nameSearchScope } from "@ValenceClient/requests/nameSearchScope";
import type { InteractiveSearchDialogProps } from "@ValenceScreens/components/AdminArea/components/TitlePage/components/InteractiveSearchDialog/InteractiveSearchDialog.types";
import { t } from "@ValenceI18n/t";

/**
 * Interactive search for a title: every release the indexers have for it, judged and best first,
 * refused ones with why, and any one of them to fetch in place of whatever is downloading — or a
 * magnet link pasted by hand, fetched and filed the same way.
 *
 * @param request - The title's request, or nothing while the dialog is closed.
 * @param scope - The season, in its packs, or the episode to search for, or nothing for all of it.
 * @param onClose - Told when it was dismissed.
 * @param onPicked - Told the request once a release picked is on its way.
 */
const InteractiveSearchDialog = ({
  request,
  scope = null,
  onClose,
  onPicked,
}: InteractiveSearchDialogProps) => {
  const title =
    request === null
      ? t("screens.adminArea.titlePage.interactiveSearch")
      : scope === null
        ? t("screens.adminArea.titlePage.interactiveSearchDialog.interactiveSearchForTitle", {
            title: request.title,
          })
        : t("screens.adminArea.titlePage.interactiveSearchDialog.interactiveSearchForTitleScope", {
            title: request.title,
            scope: nameSearchScope(scope),
          });

  return (
    <Dialog
      label={title}
      open={request !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      size="stage"
    >
      <DialogHeader compact close closeLabel={t("common.close")}>
        <DialogTitle>{title}</DialogTitle>
        <DialogSubtitle>
          {scope !== null && scope.episode === null
            ? t("screens.adminArea.titlePage.interactiveSearchDialog.onlyWholeSeasonReleases")
            : t("screens.adminArea.titlePage.interactiveSearchDialog.pickingOneReplaces")}
        </DialogSubtitle>
      </DialogHeader>

      <DialogContent>
        <div className="flex min-h-0 flex-1 flex-col gap-3">
          {request === null ? null : (
            <>
              <MagnetForm
                request={request}
                scope={scope}
                onPicked={(picked) => {
                  onPicked(picked);
                  onClose();
                }}
              />

              <RequestReleasesTab
                request={request}
                scope={scope}
                onPicked={(picked) => {
                  onPicked(picked);
                  onClose();
                }}
              />
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

InteractiveSearchDialog.displayName = "InteractiveSearchDialog";

export { InteractiveSearchDialog };
