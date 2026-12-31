import { groupedMenuColumn } from "@ValenceScreens/components/GroupedMenu/groupedMenuColumn";
import { useCallback, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bin as BinFilledIcon,
  Calendar as CalendarFilledIcon,
  ListCheck as ListCheckFilledIcon,
  Pen as PenFilledIcon,
  Plus as PlusFilledIcon,
  RefreshCw as RefreshCwFilledIcon,
} from "@keyline-icons/react/fill";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { AlertDialog } from "@ValenceLabs/core/components/AlertDialog/AlertDialog";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { DataTable } from "@ValenceLabs/core/components/DataTable/DataTable";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { refreshLiveSource } from "@ValenceClient/live/refreshLiveSource";
import { removeLiveSource } from "@ValenceClient/live/removeLiveSource";
import { liveQueries } from "@ValenceClient/query/liveQueries";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { failureOfRefusal } from "@ValenceScreens/admin/failureOf";
import { EditLiveSourceDialog } from "@ValenceScreens/components/AdminArea/components/LiveTvPanel/components/EditLiveSourceDialog/EditLiveSourceDialog";
import { LiveGuideDialog } from "@ValenceScreens/components/AdminArea/components/LiveTvPanel/components/LiveGuideDialog/LiveGuideDialog";
import { AddLiveSourceDialog } from "@ValenceScreens/components/AdminArea/components/LiveTvPanel/components/AddLiveSourceDialog/AddLiveSourceDialog";
import { XtreamAccountLine } from "@ValenceScreens/components/AdminArea/components/LiveTvPanel/components/XtreamAccountLine/XtreamAccountLine";
import { XtreamCategoriesDialog } from "@ValenceScreens/components/AdminArea/components/LiveTvPanel/components/XtreamCategoriesDialog/XtreamCategoriesDialog";
import { describeSince } from "@ValenceScreens/components/AdminArea/describeSince";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { PanelCardAction } from "@ValenceScreens/components/PanelCardAction/PanelCardAction";
import { translateMessage } from "@ValenceI18n/translateMessage";
import { t } from "@ValenceI18n/t";
import type { DataTableColumn } from "@ValenceLabs/core/components/DataTable/DataTable.types";
import type { LiveSource, LiveSourceKind } from "@ValenceContracts/schemas/LiveTv";

const KIND_NAMES: Readonly<Record<LiveSourceKind, string>> = {
  stream: t("screens.adminArea.liveTvPanel.oneStream"),
  playlistUrl: t("screens.adminArea.liveTvPanel.playlistAddress"),
  playlistFile: t("screens.adminArea.liveTvPanel.playlistFile"),
  tuner: t("screens.adminArea.liveTvPanel.tuner"),
  embed: t("screens.adminArea.liveTvPanel.embeddedPage"),
  xtream: t("screens.adminArea.liveTvPanel.xtream"),
};

/**
 * The live TV sources this server plays from — single streams, embedded pages, playlists, Xtream
 * accounts and tuners — each with how many channels it gave when it was last read, when that was,
 * and anything wrong with it, and ways to add one, read one again now, or remove one with its
 * channels and guide. An Xtream account also shows its state as the provider last gave it, and
 * which of the provider's categories it brings in can be chosen again.
 */
const LiveTvPanel = () => {
  const cache = useQueryClient();
  const sources = useQuery(liveQueries.sources());
  const [isAdding, setIsAdding] = useState(false);
  const [removing, setRemoving] = useState<LiveSource | null>(null);
  const [reading, setReading] = useState<string | null>(null);
  const [guiding, setGuiding] = useState<LiveSource | null>(null);
  const [editing, setEditing] = useState<LiveSource | null>(null);
  const [choosing, setChoosing] = useState<LiveSource | null>(null);

  const reread = useCallback(() => cache.invalidateQueries({ queryKey: liveQueries.key }), [cache]);

  const columns = useMemo<DataTableColumn<LiveSource>[]>(
    () => [
      {
        id: "name",
        header: t("common.name"),
        accessorFn: (source) => source.name,
        meta: { fills: true },
        cell: ({ row }) => (
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="flex items-center gap-2">
              <span className="truncate font-medium text-text">{row.original.name}</span>
              <Badge size="sm">{KIND_NAMES[row.original.kind]}</Badge>
            </span>
            {row.original.address === null ? null : (
              <span className="truncate text-xs text-muted">{row.original.address}</span>
            )}
            {row.original.kind === "xtream" ? <XtreamAccountLine source={row.original} /> : null}
            {row.original.problem === null ? null : (
              <span className="text-xs text-error">{translateMessage(row.original.problem)}</span>
            )}
          </span>
        ),
      },
      {
        id: "channels",
        header: t("screens.adminArea.liveTvPanel.channels"),
        accessorFn: (source) => source.channelCount,
        cell: ({ row }) => (
          <span className="whitespace-nowrap tabular-nums text-muted">
            {t("common.count.channels", { count: row.original.channelCount })}
          </span>
        ),
      },
      {
        id: "read",
        header: t("screens.adminArea.librariesPanel.lastRead"),
        accessorFn: (source) => source.refreshedAt ?? "",
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs text-muted">
            {describeSince(row.original.refreshedAt, Date.now())}
          </span>
        ),
      },
      groupedMenuColumn(
        (item) => item.name,
        (item) => [
          {
            items: [
              {
                id: "read",
                label: t("screens.adminArea.overviewPanel.diskUsageCard.rescan"),
                icon: RefreshCwFilledIcon,
                isDisabled: reading !== null,
                onChoose: () => {
                  setReading(item.id);
                  void refreshLiveSource(item.id)
                    .then(async (sent) => {
                      tellOutcome(
                        t("screens.adminArea.liveTvPanel.readNameCountChannels", {
                          name: item.name,
                          count: String(sent.value?.channelCount ?? 0),
                        }),
                        failureOfRefusal(sent.refusal),
                      );
                      await reread();
                    })
                    .finally(() => {
                      setReading(null);
                    });
                },
              },
            ],
          },
          {
            items: [
              {
                id: "edit",
                label: t("screens.adminArea.liveTvPanel.edit"),
                icon: PenFilledIcon,
                onChoose: () => {
                  setEditing(item);
                },
              },
              ...(item.kind === "xtream"
                ? [
                    {
                      id: "categories",
                      label: t("screens.adminArea.liveTvPanel.categories"),
                      icon: ListCheckFilledIcon,
                      onChoose: () => {
                        setChoosing(item);
                      },
                    },
                  ]
                : []),
              {
                id: "guide",
                label: t("screens.adminArea.liveTvPanel.tvGuide"),
                icon: CalendarFilledIcon,
                onChoose: () => {
                  setGuiding(item);
                },
              },
            ],
          },
          {
            items: [
              {
                id: "remove",
                label: t("common.forget"),
                icon: BinFilledIcon,
                isDestructive: true,
                onChoose: () => {
                  setRemoving(item);
                },
              },
            ],
          },
        ],
      ),
    ],
    [reading, reread],
  );

  return (
    <Card
      title={t("common.liveTv")}
      padding="none"
      actions={
        <PanelCardAction
          icon={PlusFilledIcon}
          onClick={() => {
            setIsAdding(true);
          }}
        >
          {t("screens.adminArea.liveTvPanel.addASource")}
        </PanelCardAction>
      }
    >
      {sources.isError ? (
        <ErrorState
          size="compact"
          title={t("common.thatCouldNotBeRead")}
          tryAgainLabel={t("common.tryAgain")}
          tryingAgain={sources.isFetching}
          onTryAgain={() => {
            void sources.refetch();
          }}
        />
      ) : sources.isPending ? (
        <Spinner center="area" size="sm" label={t("common.reading")} />
      ) : (
        <DataTable
          height="fill"
          label={t("common.liveTv")}
          columns={columns}
          rows={sources.data}
          getRowId={(source) => source.id}
          empty={t("screens.adminArea.liveTvPanel.noSourcesYet")}
        />
      )}

      <AddLiveSourceDialog
        isOpen={isAdding}
        onClose={() => {
          setIsAdding(false);
        }}
        onAdded={() => {
          void reread();
        }}
      />

      <EditLiveSourceDialog
        source={editing}
        onClose={() => {
          setEditing(null);
        }}
        onChanged={() => {
          void reread();
        }}
      />

      <XtreamCategoriesDialog
        source={choosing}
        onClose={() => {
          setChoosing(null);
        }}
        onChanged={() => {
          void reread();
        }}
      />

      <LiveGuideDialog
        source={guiding}
        onClose={() => {
          setGuiding(null);
        }}
        onChanged={() => {
          void reread();
        }}
      />

      <AlertDialog
        title={
          removing === null
            ? t("screens.adminArea.liveTvPanel.removeThisSource")
            : t("common.removeName", { name: removing.name })
        }
        detail={t("screens.adminArea.liveTvPanel.itsChannelsAndGuideGoWithIt")}
        confirmLabel={t("common.forget")}
        destructive
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRemoving(null);
          }
        }}
        onConfirm={() => {
          const gone = removing;

          setRemoving(null);

          if (gone !== null) {
            void removeLiveSource(gone.id).then(async (sent) => {
              tellOutcome(
                t("common.removedName", { name: gone.name }),
                failureOfRefusal(sent.refusal),
              );
              await reread();
            });
          }
        }}
      />
    </Card>
  );
};

LiveTvPanel.displayName = "LiveTvPanel";

export { LiveTvPanel };
