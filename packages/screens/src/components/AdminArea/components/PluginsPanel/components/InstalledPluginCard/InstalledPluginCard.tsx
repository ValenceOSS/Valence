import { translateMessage } from "@ValenceI18n/translateMessage";
import { t } from "@ValenceI18n/t";
import {
  Bin as BinIcon,
  Download as DownloadIcon,
  MoreHorizontal as EllipsisIcon,
  RotateCcw as RotateCcwIcon,
  Settings as SettingsIcon,
  ShieldCheck as ShieldCheckIcon,
  Terminal as TerminalIcon,
  TriangleAlert as TriangleAlertIcon,
} from "@keyline-icons/react/fill";
import { Alert } from "@ValenceLabs/core/components/Alert/Alert";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { DropdownGroup } from "@ValenceLabs/core/components/DropdownGroup/DropdownGroup";
import { DropdownItem } from "@ValenceLabs/core/components/DropdownItem/DropdownItem";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Separator } from "@ValenceLabs/core/components/Separator/Separator";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { Tooltip } from "@ValenceLabs/core/components/Tooltip/Tooltip";
import { cn } from "@ValenceLabs/core/functions/cn";
import { PluginLogo } from "@ValenceScreens/components/AdminArea/components/PluginsPanel/components/PluginLogo/PluginLogo";
import type { InstalledPluginCardProps } from "@ValenceScreens/components/AdminArea/components/PluginsPanel/components/InstalledPluginCard/InstalledPluginCard.types";

const STATES = {
  running: { label: t("common.running"), tone: "success" },
  idle: { label: t("screens.pluginsPanel.installedPluginCard.ready"), tone: "success" },
  stopped: { label: t("common.off"), tone: "ended" },
  failed: { label: t("common.failed"), tone: "error" },
  upgrading: { label: t("screens.pluginsPanel.installedPluginCard.updating"), tone: "working" },
} as const;

/**
 * One installed plugin as a labs ListRow: what it is, whether Valence vouches for it, how it is
 * getting on, and the controls to turn it off, update it, open the pages it adds for
 * administrators, and a menu to change its settings, read its log, roll it back or remove it.
 *
 * @param plugin - The plugin.
 * @param isBusy - Whether something is being done to it.
 * @param onToggle - Told to turn it on or off.
 * @param onSettings - Told to open its settings.
 * @param onRollback - Told to put back the version an upgrade replaced.
 * @param onUpdate - Told to fetch the newer version from the catalogue.
 * @param onRemove - Told to remove it.
 * @param onOpenPage - Told to open one of its administrator pages.
 * @param trouble - What went wrong the last time its work failed, within the last hour, where it
 *   did; a plugin that is on but failing says so rather than looking ready.
 * @param onOpenLogs - Told to open the log at what this plugin said, where that can be done.
 */
const InstalledPluginCard = ({
  plugin,
  isBusy,
  onToggle,
  onSettings,
  onUpdate,
  onRollback,
  onRemove,
  onOpenPage,
  trouble = null,
  onOpenLogs,
}: InstalledPluginCardProps) => {
  const state = STATES[plugin.state];
  const adminPages = plugin.pages.filter((page) => page.placement === "admin");
  const hasSettings = plugin.settings.length > 0 || plugin.webhooks.length > 0;
  const trustSaid =
    plugin.trust === "trusted"
      ? t("screens.pluginsPanel.trustBadge.keyYouTrust")
      : t("common.notSigned");
  const status =
    plugin.isEnabled && trouble !== null && plugin.state !== "failed" ? (
      <Tooltip label={trouble}>
        <span tabIndex={0} className="inline-flex rounded-full outline-none">
          <Badge size="sm" tone="warning" soft>
            {t("screens.pluginsPanel.installedPluginCard.havingTrouble")}
          </Badge>
        </span>
      </Tooltip>
    ) : (
      <Badge size="sm" tone={plugin.isEnabled ? state.tone : "ended"} soft>
        {plugin.isEnabled ? state.label : t("common.off")}
      </Badge>
    );

  return (
    <ListRow
      inline
      title={plugin.name}
      media={
        <span className="relative flex">
          <PluginLogo iconUrl={plugin.iconUrl} />
          {plugin.trust === "official" ? null : (
            <Tooltip label={trustSaid}>
              <span
                tabIndex={0}
                aria-label={trustSaid}
                className={cn(
                  "absolute -end-1.5 -bottom-1.5 flex size-5 items-center justify-center rounded-full bg-raised outline-none",
                  plugin.trust === "trusted" ? "text-muted" : "text-warning",
                )}
              >
                <Icon
                  of={plugin.trust === "trusted" ? ShieldCheckIcon : TriangleAlertIcon}
                  size={14}
                  tone="inherit"
                />
              </span>
            </Tooltip>
          )}
        </span>
      }
      description={
        <span className="flex flex-col gap-2">
          <span className="flex flex-col gap-0.5">
            <span className="line-clamp-2">{plugin.description}</span>
            <span className="text-xs tabular-nums">{plugin.version}</span>
          </span>
          {plugin.problem === null ? null : (
            <Alert
              title={t("screens.pluginsPanel.installedPluginCard.itStoppedWorking")}
              tone="error"
            >
              {translateMessage(plugin.problem)}
            </Alert>
          )}
        </span>
      }
    >
      {status}

      {plugin.updateAvailable === null ? null : (
        <Button
          size="sm"
          variant="ghost"
          shape="pill"
          icon={DownloadIcon}
          label={t("screens.pluginsPanel.installedPluginCard.updateToUpdateAvailable", {
            updateAvailable: plugin.updateAvailable,
          })}
          disabled={isBusy}
          onClick={onUpdate}
        />
      )}

      {adminPages.map((page) => (
        <Button
          key={page.id}
          size="sm"
          variant="secondary"
          shape="pill"
          onClick={() => {
            onOpenPage({ pageId: page.id, title: page.title });
          }}
        >
          {page.title}
        </Button>
      ))}

      <Switch
        label={
          plugin.isEnabled
            ? t("common.turnNameOff", { name: plugin.name })
            : t("common.turnNameOn", { name: plugin.name })
        }
        hideLabel
        checked={plugin.isEnabled}
        disabled={isBusy}
        onCheckedChange={() => {
          onToggle();
        }}
      />

      <Button
        size="sm"
        variant="ghost"
        shape="pill"
        icon={EllipsisIcon}
        label={t("common.actionsForName", { name: plugin.name })}
      >
        <ButtonMenu align="end">
          {hasSettings || onOpenLogs !== undefined ? (
            <DropdownGroup>
              {hasSettings ? (
                <DropdownItem icon={SettingsIcon} onClick={onSettings}>
                  {t("common.settings")}
                </DropdownItem>
              ) : null}
              {onOpenLogs === undefined ? null : (
                <DropdownItem icon={TerminalIcon} onClick={onOpenLogs}>
                  {t("common.readTheLogs")}
                </DropdownItem>
              )}
            </DropdownGroup>
          ) : null}
          {plugin.previousVersion === null ? null : (
            <DropdownGroup>
              <DropdownItem icon={RotateCcwIcon} disabled={isBusy} onClick={onRollback}>
                {t("screens.adminArea.pluginsPanel.rollBackToVersion", {
                  version: plugin.previousVersion,
                })}
              </DropdownItem>
            </DropdownGroup>
          )}
          {hasSettings || onOpenLogs !== undefined || plugin.previousVersion !== null ? (
            <Separator inset="menu" />
          ) : null}
          <DropdownItem icon={BinIcon} tone="error" disabled={isBusy} onClick={onRemove}>
            {t("common.forget")}
          </DropdownItem>
        </ButtonMenu>
      </Button>
    </ListRow>
  );
};

InstalledPluginCard.displayName = "InstalledPluginCard";

export { InstalledPluginCard };
