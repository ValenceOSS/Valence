import { ChevronRight as ChevronRightIcon, Tv as TvIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { controlDevice } from "@ValenceClient/video/controlledDevice";
import { sendVideoCommand } from "@ValenceClient/video/videoDevices";
import { useVideoDevices } from "@ValenceClient/video/useVideoDevices";
import type { PlayOnDialogProps } from "@ValenceScreens/components/PlayOnDialog/PlayOnDialog.types";
import { t } from "@ValenceI18n/t";
import { readPlaybackPreferences } from "@ValenceScreens/playback/playbackPreferences";

/**
 * The televisions a film can be sent to: each of this person's Apple TVs with Valence open, and
 * what it is watching now. Choosing one starts the film there, from where this person had got to,
 * and makes this device its remote.
 *
 * @param media - The film or episode to send, or nothing while the dialog is closed.
 * @param startSeconds - Where in it to start.
 * @param onClose - Told when the dialog should close.
 * @param onSent - Told once the film has been sent, to show the remote.
 */
const PlayOnDialog = ({ media, startSeconds, onClose, onSent }: PlayOnDialogProps) => {
  const televisions = useVideoDevices(media !== null).filter((device) => device.kind === "tv");

  return (
    <Dialog
      label={t("common.playOn")}
      open={media !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogHeader close closeLabel={t("common.close")}>
        <DialogTitle>{t("common.playOn")}</DialogTitle>
        {media === null ? null : <DialogSubtitle>{media.title}</DialogSubtitle>}
      </DialogHeader>

      <DialogContent>
        {televisions.length === 0 ? (
          <p className="font-body text-sm text-muted">
            {t("screens.playOnDialog.openValenceOnYourAppleTV")}
          </p>
        ) : (
          <ul className="flex flex-col gap-1">
            {televisions.map((device) => (
              <li key={device.clientId}>
                <Button
                  variant="ghost"
                  tooltip={false}
                  aria-label={t("common.playOnLabel", { label: device.label })}
                  className="flex h-auto w-full items-center justify-start gap-3 p-3 text-start"
                  onClick={() => {
                    if (media === null) {
                      return;
                    }

                    const { subtitleLanguage, audioLanguage } = readPlaybackPreferences();

                    void sendVideoCommand(device.clientId, {
                      kind: "play",
                      mediaId: media.id,
                      startSeconds: Math.floor(startSeconds),
                      subtitleLanguage,
                      audioLanguage,
                    });
                    controlDevice({ clientId: device.clientId, label: device.label });
                    onSent();
                  }}
                >
                  <Icon of={TvIcon} size={22} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-semibold text-text">{device.label}</span>
                    <span className="truncate text-xs text-muted">
                      {device.nowWatching === null
                        ? t("screens.playOnDialog.notPlayingAnything")
                        : `${device.nowWatching.isPlaying ? t("common.playing") : t("common.pausedOn")} ${device.nowWatching.title}`}
                    </span>
                  </span>
                  <Icon of={ChevronRightIcon} size={16} />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
};

PlayOnDialog.displayName = "PlayOnDialog";

export { PlayOnDialog };
