import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { PluginSurfaceView } from "@ValenceScreens/components/PluginSurfaceView/PluginSurfaceView";
import type { PluginPageDialogProps } from "@ValenceScreens/components/AdminArea/components/PluginsPanel/components/PluginPageDialog/PluginPageDialog.types";
import { t } from "@ValenceI18n/t";

/**
 * A page a plugin adds for administrators, raised over the plugins list.
 *
 * @param page - Which page, or nothing while the dialog is shut.
 * @param onClose - Told it was dismissed.
 */
const PluginPageDialog = ({ page, onClose }: PluginPageDialogProps) => (
  <Dialog
    label={page?.title ?? t("screens.pluginsPanel.pluginPageDialog.pluginPage")}
    open={page !== null}
    onOpenChange={(open) => {
      if (!open) {
        onClose();
      }
    }}
  >
    {page === null ? null : (
      <>
        <DialogHeader closeLabel={t("common.close")}>
          <DialogTitle>{page.title}</DialogTitle>
        </DialogHeader>

        <DialogContent>
          <PluginSurfaceView
            place={{ kind: "page", pluginId: page.pluginId, pageId: page.pageId }}
          />
        </DialogContent>

        <DialogFooter confirm={{ label: t("common.done"), onChoose: onClose }} />
      </>
    )}
  </Dialog>
);

PluginPageDialog.displayName = "PluginPageDialog";

export { PluginPageDialog };
