import { sayAgain } from '@ValenceI18n/sayAgain';
import {
  Bin as BinIcon,
  Download as DownloadIcon,
  Puzzle as PuzzleIcon,
  RotateCcw as RotateCcwIcon,
  Settings as SettingsIcon,
  ShieldCheck as ShieldCheckIcon,
  Terminal as TerminalIcon,
  TriangleAlert as TriangleAlertIcon,
} from '@keyline-icons/react/fill';
import { ActionMenu } from '@ValenceUI/ActionMenu';
import { cn } from '@ValenceUI/cn';
import { Badge } from '@ValenceUI/Badge';
import { Button } from '@ValenceUI/Button';
import { Callout } from '@ValenceUI/Callout';
import { Icon } from '@ValenceUI/Icon';
import { Switch } from '@ValenceUI/Switch';
import { Tooltip } from '@ValenceUI/Tooltip';
import type { InstalledPluginCardProps } from './InstalledPluginCard.types';
import { say } from '@ValenceI18n/say';

const STATES = {
  running: { label: say('common.running'), tone: 'success' },
  idle: { label: say('screens.pluginsPanel.installedPluginCard.ready'), tone: 'success' },
  stopped: { label: say('common.off'), tone: 'ended' },
  failed: { label: say('common.failed'), tone: 'danger' },
  upgrading: { label: say('screens.pluginsPanel.installedPluginCard.updating'), tone: 'busy' },
} as const;

/**
 * One installed plugin: what it is, whether Valence vouches for it, how it is getting on, and the
 * controls to turn it off, change its settings, update it, open the pages it adds for
 * administrators, or remove it.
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
  const adminPages = plugin.pages.filter((page) => page.placement === 'admin');
  const status =
    plugin.isEnabled && trouble !== null && plugin.state !== 'failed' ? (
      <Tooltip label={trouble}>
        <span
          tabIndex={0}
          className="inline-flex rounded-full outline-none focus-visible:focus-ring"
        >
          <Badge size="sm" tone="warning">
            {say('screens.pluginsPanel.installedPluginCard.havingTrouble')}
          </Badge>
        </span>
      </Tooltip>
    ) : plugin.isEnabled ? (
      <Badge size="sm" tone={state.tone}>
        {state.label}
      </Badge>
    ) : (
      <Badge size="sm" tone="ended">
        {say('common.off')}
      </Badge>
    );

  return (
    <li className="flex flex-col gap-3 px-5 py-4">
      <div className="flex items-center gap-4">
        <span className="relative flex shrink-0">
          {plugin.iconUrl === null || !plugin.iconUrl.startsWith('/api/') ? (
            <span className="flex size-10 items-center justify-center rounded-lg bg-[var(--surface-hover)] text-text-muted">
              <Icon of={PuzzleIcon} size={18} />
            </span>
          ) : (
            <img src={plugin.iconUrl} alt="" className="size-10 rounded-lg object-cover" />
          )}
          {plugin.trust === 'official' ? null : (
            <Tooltip
              label={
                plugin.trust === 'trusted'
                  ? say('screens.pluginsPanel.trustBadge.keyYouTrust')
                  : say('common.notSigned')
              }
            >
              <span
                tabIndex={0}
                aria-label={
                  plugin.trust === 'trusted'
                    ? say('screens.pluginsPanel.trustBadge.keyYouTrust')
                    : say('common.notSigned')
                }
                className={cn(
                  'absolute -end-1.5 -bottom-1.5 flex size-5 items-center justify-center rounded-full bg-[var(--card-face)] outline-none focus-visible:focus-ring',
                  plugin.trust === 'trusted' ? 'text-text-muted' : 'text-highlight',
                )}
              >
                <Icon
                  of={plugin.trust === 'trusted' ? ShieldCheckIcon : TriangleAlertIcon}
                  size={14}
                  tone="inherit"
                />
              </span>
            </Tooltip>
          )}
        </span>

        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate text-[0.9375rem] font-medium text-text">{plugin.name}</span>
            <span className="text-xs tabular-nums text-text-muted">{plugin.version}</span>
          </div>

          <Tooltip label={plugin.description}>
            <p className="line-clamp-1 text-xs text-text-muted">{plugin.description}</p>
          </Tooltip>
        </div>

        <span className="flex shrink-0 md:w-36 md:justify-end">{status}</span>

        <div className="flex shrink-0 items-center justify-end gap-2">
          {plugin.updateAvailable === null ? (
            <span aria-hidden className="size-7 shrink-0" />
          ) : (
            <Button
              size="sm"
              variant="ghost"
              isIconOnly
              label={say('screens.pluginsPanel.installedPluginCard.updateToUpdateAvailable', {
                updateAvailable: plugin.updateAvailable,
              })}
              disabled={isBusy}
              onClick={onUpdate}
              className="rounded-md"
            >
              <Icon of={DownloadIcon} size={16} tone="inherit" />
            </Button>
          )}

          {adminPages.map((page) => (
            <Button
              key={page.id}
              size="sm"
              variant="secondary"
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
                ? say('common.turnNameOff', { name: plugin.name })
                : say('common.turnNameOn', { name: plugin.name })
            }
            isLabelHidden
            isOn={plugin.isEnabled}
            disabled={isBusy}
            onToggle={onToggle}
          />

          <ActionMenu
            label={say('common.actionsForName', { name: plugin.name })}
            groups={[
              ...(plugin.settings.length === 0 && plugin.webhooks.length === 0
                ? []
                : [
                    {
                      items: [
                        {
                          id: 'settings',
                          label: say('common.settings'),
                          icon: <Icon of={SettingsIcon} size={15} />,
                          onChoose: onSettings,
                        },
                      ],
                    },
                  ]),
              ...(onOpenLogs === undefined
                ? []
                : [
                    {
                      items: [
                        {
                          id: 'logs',
                          label: say('common.readTheLogs'),
                          icon: <Icon of={TerminalIcon} size={15} />,
                          onChoose: onOpenLogs,
                        },
                      ],
                    },
                  ]),
              ...(plugin.previousVersion === null
                ? []
                : [
                    {
                      items: [
                        {
                          id: 'rollback',
                          label: say('screens.adminArea.pluginsPanel.rollBackToVersion', {
                            version: plugin.previousVersion,
                          }),
                          icon: <Icon of={RotateCcwIcon} size={15} />,
                          isDisabled: isBusy,
                          onChoose: onRollback,
                        },
                      ],
                    },
                  ]),
              {
                items: [
                  {
                    id: 'remove',
                    label: say('common.forget'),
                    icon: <Icon of={BinIcon} size={15} />,
                    isDestructive: true,
                    isDisabled: isBusy,
                    onChoose: onRemove,
                  },
                ],
              },
            ]}
          />
        </div>
      </div>

      {plugin.problem === null ? null : (
        <Callout
          title={say('screens.pluginsPanel.installedPluginCard.itStoppedWorking')}
          tone="danger"
          className="ms-14"
        >
          {sayAgain(plugin.problem)}
        </Callout>
      )}
    </li>
  );
};

InstalledPluginCard.displayName = 'InstalledPluginCard';

export { InstalledPluginCard };
