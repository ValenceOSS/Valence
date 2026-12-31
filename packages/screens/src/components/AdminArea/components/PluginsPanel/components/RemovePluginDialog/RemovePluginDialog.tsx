import { useQuery } from "@tanstack/react-query";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { describeRemoval } from "@ValenceClient/plugins/describeRemoval";
import { pluginQueries } from "@ValenceClient/query/pluginQueries";
import type { RemovePluginDialogProps } from "@ValenceScreens/components/AdminArea/components/PluginsPanel/components/RemovePluginDialog/RemovePluginDialog.types";
import { t } from "@ValenceI18n/t";

/**
 * Asks before removing a plugin, listing what goes with it — what it kept, the accounts people
 * connected, what it added to roles, webhooks and themes — read from the server as the dialog opens,
 * and offering to turn it off instead, which keeps all of that for later.
 *
 * @param plugin - The plugin to remove, or null while nothing is being removed.
 * @param isBusy - Whether it is being removed or turned off now.
 * @param onClose - Told when it was dismissed without doing anything.
 * @param onTurnOff - Told to turn it off instead, keeping everything.
 * @param onConfirm - Told to remove it.
 */
const RemovePluginDialog = ({
  plugin,
  isBusy,
  onClose,
  onTurnOff,
  onConfirm,
}: RemovePluginDialogProps) => {
  const removal = useQuery({
    ...pluginQueries.removal(plugin?.id ?? ""),
    enabled: plugin !== null,
  });
  const title =
    plugin === null
      ? t("screens.pluginsPanel.removePluginDialog.removeThisPlugin")
      : t("common.removeName", { name: plugin.name });
  const lines = removal.data === undefined ? [] : describeRemoval(removal.data);

  return (
    <Dialog
      label={title}
      open={plugin !== null}
      onOpenChange={(open) => {
        if (!open && !isBusy) {
          onClose();
        }
      }}
    >
      <DialogHeader closeLabel={t("common.close")}>
        <DialogTitle>{title}</DialogTitle>
      </DialogHeader>

      <DialogContent>
        <div className="flex flex-col gap-3 text-sm text-muted">
          <p>{t("screens.pluginsPanel.removePluginDialog.itStopsAtOnceAndCannot")}</p>

          {removal.isPending ? (
            <Spinner
              size="sm"
              label={t("screens.pluginsPanel.removePluginDialog.findingWhatGoesWithIt")}
            />
          ) : removal.isError ? (
            <p>{t("screens.pluginsPanel.removePluginDialog.valenceCouldNotSayWhatIt")}</p>
          ) : lines.length === 0 ? (
            <p>{t("screens.pluginsPanel.removePluginDialog.itKeptNothingAndNobodyConnected")}</p>
          ) : (
            <ul className="flex list-disc flex-col gap-1.5 ps-5 text-text">
              {lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}

          {plugin?.isEnabled === true ? (
            <p>{t("screens.pluginsPanel.removePluginDialog.turningItOffInsteadKeepsAll")}</p>
          ) : null}
        </div>
      </DialogContent>

      <DialogFooter
        dismiss={{ label: t("common.cancel"), onChoose: onClose, disabled: isBusy }}
        confirm={{
          label: t("common.removeIt"),
          destructive: true,
          loading: isBusy,
          onChoose: onConfirm,
        }}
        {...(plugin?.isEnabled === true
          ? {
              lead: (
                <Button variant="ghost" shape="pill" disabled={isBusy} onClick={onTurnOff}>
                  {t("screens.pluginsPanel.removePluginDialog.turnItOff")}
                </Button>
              ),
            }
          : {})}
      />
    </Dialog>
  );
};

RemovePluginDialog.displayName = "RemovePluginDialog";

export { RemovePluginDialog };
