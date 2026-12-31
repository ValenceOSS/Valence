import { RotateCw as RotateCwIcon, Smartphone as SmartphoneIcon } from "@keyline-icons/react";
import { Pause as PauseFilledIcon, Play as PlayFilledIcon } from "@keyline-icons/react/fill";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Progress } from "@ValenceLabs/core/components/Progress/Progress";
import { keptFraction } from "@ValenceCore/functions/describeKeeping";
import { keepAFile, pauseAFile } from "@ValenceClient/downloads/keepingFiles";
import type { KeepingControlsProps } from "@ValenceScreens/components/DownloadList/components/KeepingControls/KeepingControls.types";
import { t } from "@ValenceI18n/t";

/**
 * What can be done about the copy of a prepared download on this machine.
 *
 * Once the copy is here, what is offered is playing it from this disk. Throwing it away is the row's
 * one delete, which lets go of this copy and the server's together.
 *
 * @param download - What the server prepared.
 * @param held - The copy on this machine, where there is one.
 */
const KeepingControls = ({ download, held }: KeepingControlsProps) => {
  const go = useNavigate();

  if (held === null) {
    return (
      <Button
        variant="secondary"
        size="sm"
        shape="pill"
        icon={SmartphoneIcon}
        onClick={() => {
          void keepAFile(download);
        }}
      >
        {t("screens.downloadList.keepingControls.keepOnThisDevice")}
      </Button>
    );
  }

  if (held.state === "here") {
    return (
      <Button
        variant="primary"
        size="sm"
        shape="pill"
        icon={PlayFilledIcon}
        onClick={() => {
          void go({ to: "/kept/$downloadId", params: { downloadId: download.id } });
        }}
      >
        {t("common.play")}
      </Button>
    );
  }

  if (held.state === "failed") {
    return (
      <Button
        variant="secondary"
        size="sm"
        shape="pill"
        icon={RotateCwIcon}
        onClick={() => {
          void pauseAFile(download.id, false);
        }}
      >
        {t("common.tryAgain")}
      </Button>
    );
  }

  return (
    <>
      {held.state !== "fetching" ? null : (
        <Progress
          thin
          value={keptFraction(held) ?? 0}
          max={1}
          label={t("screens.downloadList.keepingControls.fetchingTitleToThisDevice", {
            title: download.title,
          })}
          className="w-28"
        />
      )}

      <Button
        variant="ghost"
        size="sm"
        shape="pill"
        icon={held.state === "paused" ? PlayFilledIcon : PauseFilledIcon}
        label={
          held.state === "paused"
            ? t("common.carryOnFetchingTitle", { title: download.title })
            : t("screens.downloadList.keepingControls.stopFetchingTitleForNow", {
                title: download.title,
              })
        }
        onClick={() => {
          void pauseAFile(download.id, held.state !== "paused");
        }}
      />
    </>
  );
};

KeepingControls.displayName = "KeepingControls";

export { KeepingControls };
