import { Bin as BinIcon, MoreHorizontal as EllipsisIcon } from "@keyline-icons/react";
import { Pause as PauseFilledIcon, Play as PlayFilledIcon } from "@keyline-icons/react/fill";
import { useState } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { DropdownItem } from "@ValenceLabs/core/components/DropdownItem/DropdownItem";
import { FramedPicture } from "@ValenceLabs/core/components/FramedPicture/FramedPicture";
import { Progress } from "@ValenceLabs/core/components/Progress/Progress";
import { Separator } from "@ValenceLabs/core/components/Separator/Separator";
import { describeKeeping, keptFraction } from "@ValenceCore/functions/describeKeeping";
import { formatBytes } from "@ValenceCore/functions/formatBytes";
import { posterForAFile } from "@ValenceClient/downloads/keepingFiles";
import type { KeptTileProps } from "@ValenceScreens/components/OfflineShelf/components/KeptTile/KeptTile.types";
import { t } from "@ValenceI18n/t";

const POSTER_ASPECT = 2 / 3;

const LIFTS = [
  "transition-[translate,scale] duration-[var(--duration-fast)] ease-[var(--ease-out)]",
  "hover-hover:group-hover/tile:-translate-y-1 group-active/tile:scale-[0.98]",
  "motion-reduce:transition-none motion-reduce:hover-hover:group-hover/tile:translate-y-0",
].join(" ");

/**
 * A film or episode on this device, standing on the offline shelf as a poster: how far somebody got
 * through it, how far it has arrived while it is still arriving, and a menu to pause the transfer or
 * take it off the device. Pressing it plays it once it is all here.
 *
 * @param file - The file on this device.
 * @param watchedFraction - How much of it has been watched, where that is worth showing.
 * @param onWatch - Told to play it.
 * @param onPause - Told to stop the transfer for now, or to carry on with it.
 * @param onDelete - Told to ask about taking it off the device.
 */
const KeptTile = ({ file, watchedFraction, onWatch, onPause, onDelete }: KeptTileProps) => {
  const [isMissing, setIsMissing] = useState(!file.hasPoster);
  const isArriving = file.state === "fetching" || file.state === "paused";

  return (
    <div className="group/tile relative min-w-0">
      <Button
        variant="plain"
        morph={false}
        tooltip={false}
        disabled={file.state !== "here"}
        className="group/press flex h-auto w-full min-w-0 flex-col items-stretch justify-start gap-3 rounded-[calc(28px*var(--round))] p-0 text-start whitespace-normal focus-visible:[outline:none] [&>.v-btn-text]:contents"
        onClick={onWatch}
      >
        <span
          className={`relative block overflow-hidden rounded-[calc(28px*var(--round))] bg-wash shadow-[var(--shadow-artwork)] group-focus-visible/press:[outline:var(--focus-ring)] group-focus-visible/press:outline-offset-[-2px] ${LIFTS}`}
        >
          {isMissing ? (
            <span className="block aspect-[2/3]" />
          ) : (
            <FramedPicture
              src={posterForAFile(file.downloadId)}
              frame={null}
              aspect={POSTER_ASPECT}
              onError={() => {
                setIsMissing(true);
              }}
            />
          )}

          {watchedFraction === null ? null : (
            <Progress
              thin
              value={watchedFraction}
              max={1}
              label={t("screens.offlineShelf.howMuchOfTitleIsWatched", { title: file.title })}
              full
              className="absolute inset-x-2 bottom-2"
            />
          )}
        </span>

        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-[0.9375rem] font-semibold tracking-[-0.01em] text-text">
            {file.title}
          </span>
          <span className="truncate text-[0.8125rem] text-muted">
            {file.state === "here"
              ? `${file.quality === "original" ? t("common.original") : file.quality} · ${formatBytes(file.bytes)}`
              : describeKeeping(file)}
          </span>
        </span>
      </Button>

      {file.state !== "fetching" ? null : (
        <Progress
          thin
          value={keptFraction(file) ?? 0}
          max={1}
          label={t("screens.offlineShelf.fetchingTitle", { title: file.title })}
          full
          className="mt-2"
        />
      )}

      <Button
        variant="glass"
        size="xs"
        shape="pill"
        icon={EllipsisIcon}
        label={t("common.moreForTitle", { title: file.title })}
        className="absolute end-2 top-2 opacity-0 transition-opacity group-focus-within/tile:opacity-100 hover-hover:group-hover/tile:opacity-100 data-popup-open:opacity-100"
      >
        <ButtonMenu align="end">
          {isArriving ? (
            <>
              <DropdownItem
                icon={file.state === "paused" ? PlayFilledIcon : PauseFilledIcon}
                onClick={() => {
                  onPause(file.state !== "paused");
                }}
              >
                {file.state === "paused"
                  ? t("screens.offlineShelf.carryOnFetching")
                  : t("screens.offlineShelf.stopFetchingForNow")}
              </DropdownItem>
              <Separator inset="menu" />
            </>
          ) : null}
          <DropdownItem icon={BinIcon} tone="error" onClick={onDelete}>
            {t("screens.offlineShelf.deleteFromThisDevice")}
          </DropdownItem>
        </ButtonMenu>
      </Button>
    </div>
  );
};

KeptTile.displayName = "KeptTile";

export { KeptTile };
