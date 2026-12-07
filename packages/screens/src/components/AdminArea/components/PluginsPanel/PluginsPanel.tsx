import { NothingHere } from '@ValenceUI/NothingHere';
import { sayAgainIfAny } from '@ValenceI18n/sayAgainIfAny';
import { useState } from 'react';
import { SegmentedRow } from '@ValenceUI/SegmentedRow';
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminQueries } from '@ValenceClient/query/adminQueries';
import { Puzzle as EmptyPuzzleIcon, Upload as UploadIcon } from '@keyline-icons/react/fill';
import { Callout } from '@ValenceUI/Callout';
import { ConfirmDialog } from '@ValenceUI/ConfirmDialog';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { FilePicker } from '@ValenceUI/FilePicker';
import { Icon } from '@ValenceUI/Icon';
import { Spinner } from '@ValenceUI/Spinner';
import { changePlugin } from '@ValenceClient/plugins/changePlugin';
import { previewCataloguePlugin } from '@ValenceClient/plugins/previewCataloguePlugin';
import { removePlugin } from '@ValenceClient/plugins/removePlugin';
import { uploadPluginPackage } from '@ValenceClient/plugins/uploadPluginPackage';
import { pluginQueries } from '@ValenceClient/query/pluginQueries';
import { tellOutcome } from '@ValenceScreens/admin/tellOutcome';
import { PanelCard } from '@ValenceUI/PanelCard';
import { CatalogueEntryRow } from '@ValenceScreens/components/AdminArea/components/PluginsPanel/components/CatalogueEntryRow/CatalogueEntryRow';
import { InstallReviewDialog } from '@ValenceScreens/components/AdminArea/components/PluginsPanel/components/InstallReviewDialog/InstallReviewDialog';
import { InstalledPluginCard } from '@ValenceScreens/components/AdminArea/components/PluginsPanel/components/InstalledPluginCard/InstalledPluginCard';
import { rollbackPlugin } from '@ValenceClient/plugins/rollbackPlugin';
import { usePluginWithdrawn } from '@ValenceClient/plugins/usePluginWithdrawn';
import { PluginPageDialog } from '@ValenceScreens/components/AdminArea/components/PluginsPanel/components/PluginPageDialog/PluginPageDialog';
import { RemovePluginDialog } from '@ValenceScreens/components/AdminArea/components/PluginsPanel/components/RemovePluginDialog/RemovePluginDialog';
import { TrustedKeysCard } from '@ValenceScreens/components/AdminArea/components/PluginsPanel/components/TrustedKeysCard/TrustedKeysCard';
import { PluginSettingsDialog } from '@ValenceScreens/components/AdminArea/components/PluginsPanel/components/PluginSettingsDialog/PluginSettingsDialog';
import type { InstallPreview, InstalledPlugin } from '@ValenceContracts/schemas/Plugin';
import type { PluginsPanelProps } from './PluginsPanel.types';
import { say } from '@ValenceI18n/say';

const MINUTE_MS = 60_000;

const HOUR_MS = 60 * MINUTE_MS;

/**
 * Shows everything about the plugins on this server, installed, in the catalogue, from a file and
 * the signing keys it trusts, with every install going through a review first.
 *
 * A plugin that is on but whose work has failed in the last hour says so on its card, with the
 * latest failure when pointed at, and every plugin offers its own log.
 *
 * @param onOpenLogs - Opens the log at what a plugin said, where the page can.
 */
const PluginsPanel = ({ onOpenLogs }: PluginsPanelProps) => {
  const cache = useQueryClient();
  const installed = useQuery(pluginQueries.installed());
  const catalogue = useQuery(pluginQueries.catalogue());
  const hourAgo = Math.floor(Date.now() / MINUTE_MS) * MINUTE_MS - HOUR_MS;
  const troubles = useQueries({
    queries: (installed.data?.plugins ?? []).map((plugin) => ({
      ...adminQueries.logs({
        levels: ['warn', 'error'],
        sources: ['plugins'],
        search: `plugin ${plugin.id}:`,
        sinceMs: hourAgo,
        sort: 'newest',
        limit: 1,
      }),
      refetchInterval: MINUTE_MS,
    })),
  });
  const troubleOf = (index: number): string | null => {
    const latest = troubles[index]?.data?.records[0];

    return latest === undefined ? null : latest.message.replace(/^plugin [^:]+: /u, '');
  };
  const [preview, setPreview] = useState<InstallPreview | null>(null);
  const [fetching, setFetching] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [settingsOf, setSettingsOf] = useState<InstalledPlugin | null>(null);
  const [removing, setRemoving] = useState<InstalledPlugin | null>(null);
  const [rollingBack, setRollingBack] = useState<InstalledPlugin | null>(null);
  const [page, setPage] = useState<{ pluginId: string; pageId: string; title: string } | null>(
    null,
  );
  const [isUploading, setIsUploading] = useState(false);
  const [tab, setTab] = useState<'installed' | 'available'>('installed');
  const available = (catalogue.data?.plugins ?? []).filter(
    (entry) => entry.installedVersion === null,
  );

  usePluginWithdrawn(page?.pluginId ?? null, () => {
    setPage(null);
  });

  const reread = async () => {
    await cache.invalidateQueries({ queryKey: pluginQueries.key });
  };

  const toggle = (plugin: InstalledPlugin, onDone?: () => void) => {
    setBusy(plugin.id);

    void changePlugin(plugin.id, { isEnabled: !plugin.isEnabled })
      .then(() => {
        tellOutcome(
          plugin.isEnabled
            ? say('screens.adminArea.pluginsPanel.turnedNameOff', { name: plugin.name })
            : say('screens.adminArea.pluginsPanel.turnedNameOn', { name: plugin.name }),
          null,
        );
      })
      .catch((problem: Error) => {
        tellOutcome('', problem.message);
      })
      .finally(() => {
        setBusy(null);
        onDone?.();
        void reread();
      });
  };

  const look = (pluginId: string) => {
    setFetching(pluginId);

    void previewCataloguePlugin(pluginId)
      .then(setPreview)
      .catch((problem: Error) => {
        tellOutcome('', problem.message);
      })
      .finally(() => {
        setFetching(null);
      });
  };

  return (
    <div className="flex flex-col gap-4">
      <PanelCard
        title={say('common.plugins')}
        isFlush
        actions={
          <FilePicker
            label={say('screens.adminArea.pluginsPanel.installFromAFile')}
            accept=".vplugin,.sig"
            size="sm"
            variant="secondary"
            isLoading={isUploading}
            onPickMany={(files) => {
              const plugin = files.find((file) => file.name.endsWith('.vplugin')) ?? null;
              const signature = files.find((file) => file.name.endsWith('.sig')) ?? null;

              if (plugin === null) {
                tellOutcome('', say('screens.adminArea.pluginsPanel.chooseAVpluginFileAndIts'));

                return;
              }

              setIsUploading(true);

              void uploadPluginPackage(plugin, signature)
                .then(setPreview)
                .catch((problem: Error) => {
                  tellOutcome('', problem.message);
                })
                .finally(() => {
                  setIsUploading(false);
                });
            }}
          >
            <Icon of={UploadIcon} size={14} />
            {say('screens.adminArea.pluginsPanel.installFromAFile')}
          </FilePicker>
        }
      >
        <div className="border-b border-[var(--surface-line)] px-5 py-3">
          <SegmentedRow
            label={say('screens.adminArea.pluginsPanel.whichPlugins')}
            size="sm"
            items={[
              {
                id: 'installed',
                label: say('screens.adminArea.pluginsPanel.installedCount', {
                  count: installed.data?.plugins.length ?? 0,
                }),
              },
              {
                id: 'available',
                label: say('screens.adminArea.pluginsPanel.availableCount', {
                  count: available.length,
                }),
              },
            ]}
            value={tab}
            onSelect={(id) => {
              setTab(id === 'available' ? 'available' : 'installed');
            }}
          />
          {tab === 'available' && catalogue.data?.signedBy === 'trusted' ? (
            <span className="ms-3 text-xs text-text-muted">
              {say('screens.adminArea.pluginsPanel.pluginsFromAKeyYouTrust')}
            </span>
          ) : null}
        </div>
        {tab === 'installed' ? (
          <>
            {installed.isError ? (
              <CouldNotRead
                said={say('screens.adminArea.pluginsPanel.thePluginsCouldNotBeRead')}
                isTryingAgain={installed.isFetching}
                onTryAgain={() => {
                  void installed.refetch();
                }}
              />
            ) : installed.isPending ? (
              <Spinner
                isCentered
                size="sm"
                label={say('screens.adminArea.pluginsPanel.readingThePlugins')}
              />
            ) : installed.data.plugins.length === 0 ? (
              <NothingHere
                of={EmptyPuzzleIcon}
                title={say('screens.adminArea.pluginsPanel.noPluginsYetPluginsRunIn')}
                isCompact
              />
            ) : (
              <ul className="flex flex-col divide-y divide-[var(--surface-line)]">
                {installed.data.plugins.map((plugin, at) => (
                  <InstalledPluginCard
                    key={plugin.id}
                    plugin={plugin}
                    trouble={troubleOf(at)}
                    {...(onOpenLogs === undefined
                      ? {}
                      : {
                          onOpenLogs: () => {
                            onOpenLogs({
                              view: 'logs',
                              q: `source:plugins ${plugin.id}`,
                              range: '24h',
                            });
                          },
                        })}
                    isBusy={busy === plugin.id || fetching === plugin.id}
                    onToggle={() => {
                      toggle(plugin);
                    }}
                    onSettings={() => {
                      setSettingsOf(plugin);
                    }}
                    onUpdate={() => {
                      look(plugin.id);
                    }}
                    onRollback={() => {
                      setRollingBack(plugin);
                    }}
                    onRemove={() => {
                      setRemoving(plugin);
                    }}
                    onOpenPage={(opened) => {
                      setPage({ pluginId: plugin.id, ...opened });
                    }}
                  />
                ))}
              </ul>
            )}
          </>
        ) : (
          <>
            {catalogue.isError ? (
              <CouldNotRead
                said={say('common.theCatalogueCouldNotBeRead')}
                isTryingAgain={catalogue.isFetching}
                onTryAgain={() => {
                  void catalogue.refetch();
                }}
              />
            ) : catalogue.isPending ? (
              <Spinner isCentered size="sm" label={say('common.readingTheCatalogue')} />
            ) : !catalogue.data.isReachable ? (
              <Callout
                title={say('screens.adminArea.pluginsPanel.officialPluginsAreUnavailable')}
                tone="warning"
                className="m-4"
              >
                {say('screens.adminArea.pluginsPanel.problemPluginsAlreadyInstalledKeepWorking', {
                  problem:
                    sayAgainIfAny(catalogue.data.problem) ??
                    say('common.thePluginCatalogueCouldNotBe'),
                })}
              </Callout>
            ) : available.length === 0 ? (
              <p className="px-4 py-6 text-sm text-text-muted">
                {catalogue.data.plugins.length === 0
                  ? say('screens.adminArea.pluginsPanel.theCatalogueHasNoPluginsYet')
                  : say('screens.adminArea.pluginsPanel.everyPluginInTheCatalogueIsInstalled')}
              </p>
            ) : (
              <ul className="flex flex-col divide-y divide-[var(--surface-line)]">
                {available.map((entry) => (
                  <CatalogueEntryRow
                    key={entry.id}
                    entry={entry}
                    isBusy={fetching === entry.id}
                    onInstall={() => {
                      look(entry.id);
                    }}
                  />
                ))}
              </ul>
            )}
          </>
        )}
      </PanelCard>

      {installed.data === undefined ? null : (
        <TrustedKeysCard
          keys={installed.data.trustedKeys}
          onSaved={() => {
            void reread();
          }}
        />
      )}

      <InstallReviewDialog
        preview={preview}
        onClose={() => {
          setPreview(null);
        }}
        onInstalled={() => {
          setPreview(null);
          void reread();
        }}
      />

      <PluginSettingsDialog
        plugin={settingsOf}
        redirectUri={installed.data?.redirectUri ?? null}
        onClose={() => {
          setSettingsOf(null);
        }}
        onSaved={() => {
          setSettingsOf(null);
          void reread();
        }}
      />

      <PluginPageDialog
        page={page}
        onClose={() => {
          setPage(null);
        }}
      />

      <ConfirmDialog
        title={
          rollingBack === null
            ? say('screens.adminArea.pluginsPanel.rollBackThisPlugin')
            : say('screens.adminArea.pluginsPanel.rollBackName', { name: rollingBack.name })
        }
        detail={
          rollingBack === null || rollingBack.previousVersion === null
            ? say('screens.adminArea.pluginsPanel.theEarlierVersionComesBackWithWhat')
            : say('screens.adminArea.pluginsPanel.versionComesBackWithWhat', {
                version: rollingBack.previousVersion,
              })
        }
        confirmLabel={say('screens.adminArea.pluginsPanel.rollBack')}
        isBusy={rollingBack !== null && busy === rollingBack.id}
        isOpen={rollingBack !== null}
        onClose={() => {
          setRollingBack(null);
        }}
        onConfirm={() => {
          const plugin = rollingBack;

          if (plugin === null) {
            return;
          }

          setBusy(plugin.id);

          void rollbackPlugin(plugin.id)
            .then((back) => {
              tellOutcome(
                say('screens.adminArea.pluginsPanel.rolledNameBackToVersion', {
                  name: plugin.name,
                  version: back.version,
                }),
                null,
              );
            })
            .catch((problem: Error) => {
              tellOutcome('', problem.message);
            })
            .finally(() => {
              setBusy(null);
              setRollingBack(null);
              void reread();
            });
        }}
      />

      <RemovePluginDialog
        plugin={removing}
        isBusy={removing !== null && busy === removing.id}
        onClose={() => {
          setRemoving(null);
        }}
        onTurnOff={() => {
          if (removing !== null) {
            toggle(removing, () => {
              setRemoving(null);
            });
          }
        }}
        onConfirm={() => {
          const plugin = removing;

          if (plugin === null) {
            return;
          }

          setBusy(plugin.id);

          void removePlugin(plugin.id)
            .then(() => {
              tellOutcome(say('common.removedName', { name: plugin.name }), null);
            })
            .catch((problem: Error) => {
              tellOutcome('', problem.message);
            })
            .finally(() => {
              setBusy(null);
              setRemoving(null);
              void reread();
            });
        }}
      />
    </div>
  );
};

PluginsPanel.displayName = 'PluginsPanel';

export { PluginsPanel };
