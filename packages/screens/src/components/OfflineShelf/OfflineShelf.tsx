import { useState } from "react";
import { CloudOff as CloudOffIcon } from "@keyline-icons/react";
import { useQueryClient } from "@tanstack/react-query";
import { AlertDialog } from "@ValenceLabs/core/components/AlertDialog/AlertDialog";
import { EmptyState } from "@ValenceLabs/core/components/EmptyState/EmptyState";
import { Rail } from "@ValenceLabs/core/components/Rail/Rail";
import { watchedOffline } from "@ValenceClient/offline/watchedOffline";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { KeptTile } from "@ValenceScreens/components/OfflineShelf/components/KeptTile/KeptTile";
import type { HeldFile } from "@ValenceContracts/schemas/HeldFile";
import type { OfflineShelfProps } from "@ValenceScreens/components/OfflineShelf/OfflineShelf.types";
import { t } from "@ValenceI18n/t";

const MEANINGFUL = 0.01;

/**
 * Gathers what is on the disk under the programme each thing belongs to.
 *
 * A season fetched in one press is one thing somebody did, and reading it as thirteen unrelated rows
 * makes it impossible to see at a glance whether the whole thing is here — which is the only
 * question worth asking of a shelf somebody is about to fly with.
 *
 * @param held - Everything on this device.
 * @returns The groups, films first and under no title, then each programme.
 */
const byProgramme = (held: HeldFile[]): { title: string | null; items: HeldFile[] }[] => {
  const groups = new Map<string, HeldFile[]>();

  for (const file of held) {
    const under = file.seriesTitle ?? "";

    groups.set(under, [...(groups.get(under) ?? []), file]);
  }

  return [...groups.entries()]
    .sort(([one], [other]) => one.localeCompare(other))
    .map(([title, items]) => ({ title: title === "" ? null : title, items }));
};

/**
 * What is actually on this machine, which offline is the whole of.
 *
 * Everything here can be played with nothing switched on, and that is the only promise the screen
 * makes. Something still arriving is shown arriving rather than hidden, because somebody who closed
 * the lid halfway through a transfer is owed the sight of where it got to — and because a shelf that
 * silently omitted it would look like the download had been lost.
 *
 * @param held - Everything on this device.
 * @param onWatch - Told which one to play.
 * @param onDrop - Told to let go of one.
 * @param onPause - Told to stop a transfer for now, or to carry on with it.
 */
const OfflineShelf = ({ held, onWatch, onDrop, onPause }: OfflineShelfProps) => {
  const watcher = useQueryClient().getQueryData(profileQueries.watching().queryKey)?.id ?? null;
  const [deleting, setDeleting] = useState<HeldFile | null>(null);

  if (held.length === 0) {
    return (
      <EmptyState
        icon={CloudOffIcon}
        title={t("screens.offlineShelf.nothingIsOnThisDevice")}
        detail={t("screens.offlineShelf.downloadsAreFetchedHereWhileValence")}
      />
    );
  }

  const gotTo = new Map(watchedOffline(watcher).map((entry) => [entry.mediaId, entry]));

  return (
    <div className="flex flex-col gap-10">
      {byProgramme(held).map((group) => {
        const title = group.title ?? t("common.films");

        return (
          <Rail
            key={group.title ?? "films"}
            title={title}
            cards="poster"
            turnLabels={{
              group: t("ui.rail.turnTitle", { title }),
              back: t("ui.rail.backAPageOfTitle", { title }),
              forward: t("ui.rail.forwardAPageOfTitle", { title }),
            }}
            {...(group.title === null
              ? {}
              : {
                  action: (
                    <span className="text-xs text-muted tabular-nums">
                      {t("screens.offlineShelf.hereOfTotal", {
                        here: group.items.filter((one) => one.state === "here").length.toString(),
                        total: group.items.length.toString(),
                      })}
                    </span>
                  ),
                })}
          >
            {group.items.map((file) => {
              const watched = gotTo.get(file.mediaId);
              const fraction =
                watched === undefined || watched.durationSeconds <= 0
                  ? 0
                  : watched.positionSeconds / watched.durationSeconds;

              return (
                <KeptTile
                  key={file.downloadId}
                  file={file}
                  watchedFraction={fraction < MEANINGFUL ? null : fraction}
                  onWatch={() => {
                    onWatch(file);
                  }}
                  onPause={(isPaused) => {
                    onPause(file, isPaused);
                  }}
                  onDelete={() => {
                    setDeleting(file);
                  }}
                />
              );
            })}
          </Rail>
        );
      })}

      <AlertDialog
        title={
          deleting === null
            ? t("common.deleteIt")
            : t("common.deleteTitle", { title: deleting.title })
        }
        detail={t("screens.offlineShelf.itIsRemovedFromThisDevice")}
        confirmLabel={t("common.delete")}
        dismissLabel={t("common.cancel")}
        destructive
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeleting(null);
          }
        }}
        onConfirm={() => {
          if (deleting !== null) {
            onDrop(deleting);
          }

          setDeleting(null);
        }}
      />
    </div>
  );
};

OfflineShelf.displayName = "OfflineShelf";

export { OfflineShelf, byProgramme };
