import { CircleArrowDown as CircleArrowDownIcon } from "@keyline-icons/react";
import { CircleArrowDown as CircleArrowDownFilledIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { DropdownGroup } from "@ValenceLabs/core/components/DropdownGroup/DropdownGroup";
import { DropdownItem } from "@ValenceLabs/core/components/DropdownItem/DropdownItem";
import { canKeepFiles } from "@ValenceClient/downloads/canKeepFiles";
import { describeKeptListening } from "@ValenceClient/downloads/describeKeptListening";
import { keptListeningOf } from "@ValenceClient/downloads/keptListeningOf";
import { standingOfKeptListening } from "@ValenceClient/downloads/standingOfKeptListening";
import { theKeptListening } from "@ValenceClient/downloads/theKeptListening";
import { useKeptListening } from "@ValenceClient/downloads/useKeptListening";
import { waysToKeepMusic } from "@ValenceClient/downloads/waysToKeepMusic";
import { platformInUse } from "@ValenceClient/platform/installPlatform";
import { formatBytes } from "@ValenceCore/functions/formatBytes";
import type { AudioQuality } from "@ValenceContracts/schemas/Music";
import type { DownloadToListenProps } from "@ValenceScreens/components/DownloadToListen/DownloadToListen.types";
import { t } from "@ValenceI18n/t";

/**
 * Downloads an album, a playlist, liked songs or an audiobook to this device to listen to offline,
 * choosing the quality first for music, and once begun saying how far it has got, with a way to
 * pause, carry on, fetch it again or take it off. Drawn only where this client can keep files.
 *
 * @param kind - What kind of thing it downloads.
 * @param id - Which one.
 * @param title - What it is called.
 * @param tracks - Its songs, for how much room each quality takes; none for an audiobook.
 * @param toKeep - What to keep at the quality chosen.
 */
const DownloadToListen = ({ kind, id, title, tracks, toKeep }: DownloadToListenProps) => {
  const shelf = useKeptListening();

  if (!canKeepFiles()) {
    return null;
  }

  const keep = (quality: AudioQuality) => {
    void theKeptListening().keep(keptListeningOf(toKeep(quality)));
  };
  const kept = shelf.here.find((one) => one.kind === kind && one.id === id);

  if (kept === undefined) {
    return (
      <Button
        variant="subtle"
        size="sm"
        shape="pill"
        icon={CircleArrowDownIcon}
        label={t("common.downloadTitle", { title })}
      >
        <ButtonMenu align="end">
          <DropdownGroup label={t("common.download")}>
            {kind === "audiobook" ? (
              <DropdownItem
                onClick={() => {
                  keep("lossless");
                }}
              >
                {t("common.download")}
              </DropdownItem>
            ) : (
              waysToKeepMusic(tracks).map((way) => (
                <DropdownItem
                  key={way.quality}
                  onClick={() => {
                    keep(way.quality);
                  }}
                >
                  <span className="flex flex-1 items-baseline justify-between gap-4">
                    {way.label}
                    <span className="text-xs text-muted tabular-nums">
                      {way.bytes === null ? way.detail : formatBytes(way.bytes)}
                    </span>
                  </span>
                </DropdownItem>
              ))
            )}
          </DropdownGroup>
        </ButtonMenu>
      </Button>
    );
  }

  const description = describeKeptListening(
    standingOfKeptListening(shelf, kept, platformInUse().listeningFiles.canPlay),
  );

  return (
    <Button
      variant={description.next === "remove" ? "ghost" : "subtle"}
      size="sm"
      shape="pill"
      icon={CircleArrowDownFilledIcon}
      label={description.says}
    >
      <ButtonMenu align="end">
        <DropdownGroup label={description.says}>
          {description.next === "remove" ? null : (
            <DropdownItem
              onClick={() => {
                void theKeptListening().pause(kind, id, description.next === "pause");
              }}
            >
              {description.next === "pause"
                ? t("common.pauseTitle", { title })
                : t("common.carryOnFetchingTitle", { title })}
            </DropdownItem>
          )}
          <DropdownItem
            onClick={() => {
              keep(kept.quality ?? "lossless");
            }}
          >
            {t("common.downloadItAgain")}
          </DropdownItem>
          <DropdownItem
            tone="error"
            onClick={() => {
              void theKeptListening().drop(kind, id);
            }}
          >
            {t("common.removeTheDownload")}
          </DropdownItem>
        </DropdownGroup>
      </ButtonMenu>
    </Button>
  );
};

DownloadToListen.displayName = "DownloadToListen";

export { DownloadToListen };
