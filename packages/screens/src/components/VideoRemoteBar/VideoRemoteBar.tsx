import { Tv as TvIcon } from "@keyline-icons/react";
import { Pause as PauseIcon, Play as PlayIcon } from "@keyline-icons/react/fill";
import { useVideoRemote } from "@ValenceClient/video/useVideoRemote";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import type { VideoRemoteBarProps } from "@ValenceScreens/components/VideoRemoteBar/VideoRemoteBar.types";
import { t } from "@ValenceI18n/t";

/**
 * The film this device is the remote for, kept in the corner of every page while it plays on the
 * television: which television, what is playing, and pause, with the whole remote a press away.
 * Nothing is drawn while this device controls nothing.
 *
 * @param onOpen - Told when the remote should open.
 */
const VideoRemoteBar = ({ onOpen }: VideoRemoteBarProps) => {
  const { device, watching, send } = useVideoRemote();

  if (device === null) {
    return null;
  }

  const isPlaying = watching?.isPlaying ?? false;

  return (
    <div className="pointer-events-none fixed bottom-4 start-4 z-40 pb-[env(safe-area-inset-bottom,0px)]">
      <Card look="raised" padding="none" className="pointer-events-auto">
        <div className="flex items-center gap-2 p-2 pe-3">
          <Button
            variant="plain"
            aria-label={t("screens.videoRemoteBar.openTheRemoteForLabel", {
              label: device.label,
            })}
            tooltip={false}
            className="flex h-auto min-w-0 items-center gap-2 px-0"
            onClick={onOpen}
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-wash">
              <Icon of={TvIcon} size={20} />
            </span>

            <span className="flex min-w-0 flex-col items-start">
              <span className="max-w-44 truncate text-[0.8125rem] font-semibold text-text">
                {watching?.title ?? t("common.starting")}
              </span>
              <span className="max-w-44 truncate text-xs text-muted">
                {t("screens.videoRemoteBar.onLabel", { label: device.label })}
              </span>
            </span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            icon={isPlaying ? PauseIcon : PlayIcon}
            label={isPlaying ? t("common.pause") : t("common.play")}
            disabled={watching === null}
            onClick={() => {
              send({ kind: isPlaying ? "pause" : "resume" });
            }}
          />
        </div>
      </Card>
    </div>
  );
};

VideoRemoteBar.displayName = "VideoRemoteBar";

export { VideoRemoteBar };
