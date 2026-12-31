import { useState } from "react";
import {
  File as FileIcon,
  HardDrive as HardDriveIcon,
  Layers as LayersIcon,
} from "@keyline-icons/react/fill";
import { LIBRARY_KIND_NAMES } from "@ValenceScreens/components/AdminArea/LIBRARY_KIND_NAMES";
import { ShareBar } from "@ValenceLabs/core/components/ShareBar/ShareBar";
import { formatBytes } from "@ValenceCore/functions/formatBytes";
import { driveKeyOf } from "@ValenceScreens/components/AdminArea/driveKeyOf";
import { libraryDisks } from "@ValenceScreens/components/AdminArea/libraryDisks";
import { libraryDrives } from "@ValenceScreens/components/AdminArea/libraryDrives";
import { ToggleGroup } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroup";
import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";
import { valenceOwnBytes } from "@ValenceScreens/components/AdminArea/valenceOwnBytes";
import { t } from "@ValenceI18n/t";
import { diskShares } from "@ValenceScreens/components/AdminArea/components/OverviewPanel/components/DiskUsageCard/diskShares";

import type { DiskShare } from "@ValenceScreens/components/AdminArea/components/OverviewPanel/components/DiskUsageCard/diskShares";
import type {
  DiskUsageCardProps,
  UsedShare,
} from "@ValenceScreens/components/AdminArea/components/OverviewPanel/components/DiskUsageCard/DiskUsageCard.types";

const COLOURS = {
  movies: LIBRARY_KIND_NAMES.movies.colour,
  shows: LIBRARY_KIND_NAMES.shows.colour,
  anime: LIBRARY_KIND_NAMES.anime.colour,
  music: LIBRARY_KIND_NAMES.music.colour,
  books: LIBRARY_KIND_NAMES.books.colour,
  audiobooks: LIBRARY_KIND_NAMES.audiobooks.colour,
  valence: "var(--color-text)",
  else: "var(--color-muted)",
} as const;

const ICONS = {
  movies: LIBRARY_KIND_NAMES.movies.icon,
  shows: LIBRARY_KIND_NAMES.shows.icon,
  anime: LIBRARY_KIND_NAMES.anime.icon,
  music: LIBRARY_KIND_NAMES.music.icon,
  books: LIBRARY_KIND_NAMES.books.icon,
  audiobooks: LIBRARY_KIND_NAMES.audiobooks.icon,
  valence: LayersIcon,
  else: FileIcon,
} as const;

/**
 * Which colour and icon a share is drawn with: a library by its kind, the rest by what they are.
 *
 * @param share - The share.
 * @returns Its key into the colours and icons.
 */
const lookOf = (share: UsedShare): keyof typeof COLOURS =>
  share.is === "library" ? (share.libraryKind ?? "movies") : share.is;

/**
 * How a disk is used, drawn as a bar of dots divided between each library on it, the files Valence
 * keeps, everything else and the room left, with a legend beneath it. The figure at the top is the
 * room left, beside how big the disk is. Pointing at a part of the bar or the legend lights it and
 * says more about it above the bar; the largest library is described until anything is pointed at.
 *
 * Where the libraries are spread over several disks, each can be chosen in turn, starting with the
 * one with the least room left, the datasets of a ZFS pool counting as the one disk they share.
 * Valence's own files are counted on the disk holding the folder the media service keeps its
 * previews in, with the artwork, which is kept in the same volume unless it has been moved, and are
 * left out of the others. Where the media service has not said where that folder is, or it is on no
 * disk the monitor reports, they are counted on the first disk.
 *
 * @param disks - The disks the server can see, of which those holding the libraries are drawn.
 * @param libraries - The libraries, of which those on that disk are drawn.
 * @param cache - What the media service holds on disk.
 * @param artefactRoot - Where the media service keeps its previews, or null where it has not said.
 * @param artwork - How much artwork Valence keeps.
 * @param bookPages - How much the kept pages of books hold.
 * @param onOpenLibrary - Called with a library chosen from the list, to open it.
 */
const DiskUsageCard = ({
  disks,
  libraries,
  cache,
  artefactRoot,
  artwork,
  bookPages,
  onOpenLibrary,
}: DiskUsageCardProps) => {
  const [chosenDrive, setChosenDrive] = useState<string | null>(null);
  const drives = libraryDrives(
    disks,
    libraries.map((library) => library.path),
  );
  const disk =
    drives.find((drive) => driveKeyOf(disks, drive) === chosenDrive) ?? drives[0] ?? null;

  if (disk === null) {
    return (
      <p className="py-8 text-center text-sm text-muted">
        {t("screens.adminArea.overviewPanel.diskUsageCard.notMeasured")}
      </p>
    );
  }

  /**
   * Whether a path is on the disk being drawn, counting a ZFS pool's datasets as one disk.
   *
   * @param path - The path.
   * @returns Whether it is.
   */
  const isOnThisDisk = (path: string): boolean => {
    const holding = libraryDisks(disks, [path])[0];

    return holding !== undefined && driveKeyOf(disks, holding) === driveKeyOf(disks, disk);
  };
  const onDisk = libraries.filter((library) => isOnThisDisk(library.path));
  const isValencesDrive =
    artefactRoot === null || libraryDisks(disks, [artefactRoot]).length === 0
      ? disk === drives[0]
      : isOnThisDisk(artefactRoot);
  const shares = diskShares(
    disk,
    onDisk,
    isValencesDrive ? valenceOwnBytes(cache, artwork, bookPages) : null,
    {
      valence: t("screens.adminArea.overviewPanel.diskUsageCard.valencesFiles"),
      else: t("screens.adminArea.overviewPanel.diskUsageCard.everythingElse"),
      free: t("screens.adminArea.overviewPanel.diskUsageCard.free"),
    },
  );
  const percent = new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: 1 });

  /**
   * What to say about a share beside its name above the bar.
   *
   * @param share - The share.
   * @returns The sentence.
   */
  const aboutOf = (share: DiskShare): string => {
    if (share.is === "library") {
      return t("screens.adminArea.overviewPanel.diskUsageCard.shareOfTheDisk", {
        share: percent.format(share.bytes / disk.totalBytes),
      });
    }

    if (share.is === "valence") {
      return t("screens.adminArea.overviewPanel.diskUsageCard.valenceKeeps", {
        previews: formatBytes(cache?.previews.bytes ?? 0),
        trickplay: formatBytes(cache?.trickplay.bytes ?? 0),
        sessions: formatBytes(cache?.sessions.bytes ?? 0),
        artwork: formatBytes((artwork?.bytes ?? 0) + (bookPages?.bytes ?? 0)),
      });
    }

    return share.is === "else"
      ? t("screens.adminArea.overviewPanel.diskUsageCard.elseIs")
      : t("screens.adminArea.overviewPanel.diskUsageCard.roomLeft", { mount: disk.mountPoint });
  };

  return (
    <div className="flex flex-col gap-5">
      {drives.length < 2 ? null : (
        <ToggleGroup
          label={t("screens.adminArea.overviewPanel.diskUsageCard.whichDrive")}
          size="sm"
          value={driveKeyOf(disks, disk)}
          onValueChange={(key) => {
            setChosenDrive(key);
          }}
          className="self-start"
        >
          {drives.map((drive) => (
            <Toggle key={driveKeyOf(disks, drive)} value={driveKeyOf(disks, drive)}>
              {t("screens.adminArea.overviewPanel.diskUsageCard.driveFull", {
                mount: drive.mountPoint,
                share: percent.format(
                  drive.totalBytes === 0
                    ? 0
                    : (drive.totalBytes - drive.availableBytes) / drive.totalBytes,
                ),
              })}
            </Toggle>
          ))}
        </ToggleGroup>
      )}

      <ShareBar
        label={t("screens.adminArea.overviewPanel.diskUsageCard.howTheDiskIsUsed", {
          mount: disk.mountPoint,
        })}
        parts={shares
          .filter((share): share is UsedShare => share.is !== "free")
          .map((share) => ({
            id: share.id,
            label: share.label,
            amount: share.bytes,
            colour: COLOURS[lookOf(share)],
            icon: ICONS[lookOf(share)],
            about: aboutOf(share),
            ...(share.is === "library" && onOpenLibrary !== undefined
              ? {
                  onOpen: () => {
                    onOpenLibrary(share.id);
                  },
                }
              : {}),
          }))}
        total={disk.totalBytes}
        restLabel={t("screens.adminArea.overviewPanel.diskUsageCard.free")}
        restIcon={HardDriveIcon}
        restAbout={t("screens.adminArea.overviewPanel.diskUsageCard.roomLeft", {
          mount: disk.mountPoint,
        })}
        format={(amount) => formatBytes(amount)}
        headline={{
          value: formatBytes(disk.availableBytes),
          caption: t("screens.adminArea.overviewPanel.diskUsageCard.freeOfTheDrive", {
            total: formatBytes(disk.totalBytes),
          }),
        }}
        columns={2}
      />
    </div>
  );
};

DiskUsageCard.displayName = "DiskUsageCard";

export { DiskUsageCard };
