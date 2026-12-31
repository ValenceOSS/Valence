import {
  RotateCcw as BackIcon,
  RotateCw as ForwardIcon,
  SkipForward as NextIcon,
  Stop as StopIcon,
} from "@keyline-icons/react";
import { Pause as PauseIcon, Play as PlayIcon } from "@keyline-icons/react/fill";
import { formatDuration } from "@ValenceCore/functions/formatDuration";
import { artworkUrl } from "@ValenceClient/library/artworkUrl";
import { useVideoRemote } from "@ValenceClient/video/useVideoRemote";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Slider } from "@ValenceLabs/core/components/Slider/Slider";
import type { VideoRemoteProps } from "@ValenceScreens/components/VideoRemote/VideoRemote.types";
import { t } from "@ValenceI18n/t";

const A_STEP = 10;

/**
 * This device as the remote for the television playing a film: the film's picture and name, how
 * far through it is, and the buttons a remote has — back ten seconds, play and pause, on ten,
 * on to the next episode where the television says one follows, and stop — with a bar to drag to
 * anywhere in it. The film can be brought back here from where the
 * television had got to, stopping it there.
 *
 * Closing the remote leaves the film playing; the bar in the corner opens it again.
 *
 * @param isOpen - Whether it is showing.
 * @param onClose - Told when it should close.
 * @param onPlayHere - Told which film to play here, and from where, once it is brought back.
 */
const VideoRemote = ({ isOpen, onClose, onPlayHere }: VideoRemoteProps) => {
  const { device, watching, positionSeconds, send, release } = useVideoRemote();
  const isPlaying = watching?.isPlaying ?? false;

  return (
    <Dialog
      label={
        device === null
          ? t("screens.videoRemote.remote")
          : t("screens.videoRemote.remoteForLabel", { label: device.label })
      }
      open={isOpen && device !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogHeader close closeLabel={t("common.close")}>
        <DialogTitle>{watching?.title ?? t("common.starting")}</DialogTitle>
        {device === null ? null : (
          <DialogSubtitle>
            {watching === null || watching.subtitle === null
              ? t("screens.videoRemoteBar.onLabel", { label: device.label })
              : t("screens.videoRemote.subtitleOnLabel", {
                  subtitle: watching.subtitle,
                  label: device.label,
                })}
          </DialogSubtitle>
        )}
      </DialogHeader>

      <DialogContent>
        <div className="flex flex-col gap-5">
          {watching !== null && watching.hasBackdrop ? (
            <img
              src={artworkUrl(watching.mediaId, "backdrop")}
              alt=""
              className="aspect-video w-full rounded-lg object-cover"
            />
          ) : null}

          <div className="flex flex-col gap-1">
            <Slider
              aria-label={t("screens.videoRemote.whereTheFilmIsUpTo")}
              value={positionSeconds}
              max={Math.max(watching?.durationSeconds ?? 0, 1)}
              step={1}
              disabled={watching === null}
              valueLabel={formatDuration}
              onValueCommit={(seconds: number) => {
                send({ kind: "seek", positionSeconds: seconds });
              }}
            />
            <div className="flex justify-between font-mono text-xs text-muted tabular-nums">
              <span>{formatDuration(positionSeconds)}</span>
              <span>
                -{formatDuration(Math.max((watching?.durationSeconds ?? 0) - positionSeconds, 0))}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-center gap-4">
            <Button
              variant="ghost"
              size="lg"
              icon={BackIcon}
              label={t("screens.videoRemote.backBACKBYSeconds", { BACK_BY: A_STEP.toString() })}
              disabled={watching === null}
              onClick={() => {
                send({ kind: "skip", seconds: -A_STEP });
              }}
            />

            <Button
              variant="primary"
              size="xl"
              shape="pill"
              icon={isPlaying ? PauseIcon : PlayIcon}
              label={isPlaying ? t("common.pause") : t("common.play")}
              disabled={watching === null}
              onClick={() => {
                send({ kind: isPlaying ? "pause" : "resume" });
              }}
            />

            <Button
              variant="ghost"
              size="lg"
              icon={ForwardIcon}
              label={t("screens.videoRemote.onONBYSeconds", { ON_BY: A_STEP.toString() })}
              disabled={watching === null}
              onClick={() => {
                send({ kind: "skip", seconds: A_STEP });
              }}
            />

            {watching?.hasNext === true ? (
              <Button
                variant="ghost"
                size="lg"
                icon={NextIcon}
                label={t("common.nextEpisode")}
                onClick={() => {
                  send({ kind: "next" });
                }}
              />
            ) : null}
          </div>

          <div className="flex gap-2">
            <Button
              variant="secondary"
              className="flex-1"
              disabled={watching === null}
              onClick={() => {
                if (watching === null) {
                  return;
                }

                send({ kind: "stop" });
                release();
                onClose();
                onPlayHere(watching.mediaId, positionSeconds);
              }}
            >
              {t("common.playHere")}
            </Button>

            <Button
              variant="secondary-danger"
              icon={StopIcon}
              className="flex-1"
              onClick={() => {
                send({ kind: "stop" });
                release();
                onClose();
              }}
            >
              {t("common.stop")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

VideoRemote.displayName = "VideoRemote";

export { VideoRemote };
