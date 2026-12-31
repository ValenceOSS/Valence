import { translateMessage } from "@ValenceI18n/translateMessage";
import { t } from "@ValenceI18n/t";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { formatDuration } from "@ValenceCore/functions/formatDuration";
import { describeTranscodeReuse } from "@ValenceCore/functions/describeTranscodeReuse";
import { namesOfSession } from "@ValenceScreens/devices/namesOfSession";
import { describeSessionDelivery } from "@ValenceScreens/admin/describeSessionDelivery";
import { useRunningPosition } from "@ValenceScreens/admin/useRunningPosition";
import { describeSessionHardware } from "@ValenceScreens/admin/describeSessionHardware";
import { nameOfSession } from "@ValenceScreens/admin/nameOfSession";
import { titleOfSession } from "@ValenceScreens/admin/titleOfSession";
import { episodeOfSession } from "@ValenceScreens/admin/episodeOfSession";
import { describeSize } from "@ValenceScreens/playback/describeSize";
import { StatsSummary } from "@ValenceScreens/components/StatsSummary/StatsSummary";
import { StatsCard } from "@ValenceScreens/components/StatsCard/StatsCard";
import { StatsFact } from "@ValenceScreens/components/StatsFact/StatsFact";
import { StatsSeconds } from "@ValenceScreens/components/StatsSeconds/StatsSeconds";
import { PlanAxis } from "@ValenceScreens/components/PlanAxis/PlanAxis";
import type { SessionStatsDialogProps } from "@ValenceScreens/components/AdminArea/components/SessionStatsDialog/SessionStatsDialog.types";

/**
 * Everything the server knows about one session's stream, laid out as the player's own stats for
 * nerds are: the figures that matter at a glance, then who is watching on what, what the session is
 * doing to the file and why, and how the viewer's player is keeping up. Shown to an administrator
 * rather than the viewer, as the answer to "why does this one look bad".
 *
 * @param session - The session being examined.
 * @param isOpen - Whether the dialog is showing.
 * @param onClose - Called when it is dismissed.
 */
const SessionStatsDialog = ({ session, isOpen, onClose }: SessionStatsDialogProps) => {
  const { playback } = session;
  const names = namesOfSession(session);
  const health = playback?.health ?? null;
  const running = useRunningPosition(playback);
  const plan = playback?.plan ?? null;
  const episode = episodeOfSession(session);
  const drawn =
    health === null || health.presentedWidth === 0
      ? null
      : describeSize(health.presentedWidth, health.presentedHeight);
  const status =
    playback === null
      ? null
      : playback.isPlaying
        ? t("common.playing")
        : playback.pausedByAdmin
          ? t("screens.adminArea.sessionStatsDialog.pausedByAnAdmin")
          : t("common.paused");

  return (
    <Dialog
      label={t("common.streamStats")}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogHeader close closeLabel={t("common.close")}>
        <DialogTitle>{t("common.streamStats")}</DialogTitle>
        <DialogSubtitle>
          {playback === null
            ? t("screens.adminArea.sessionStatsDialog.nothingRightNow")
            : [titleOfSession(session), episode].filter((part) => part !== null).join(" · ")}
        </DialogSubtitle>
      </DialogHeader>

      <DialogContent>
        <div className="flex flex-col gap-2 text-xs">
          {playback === null ? null : (
            <StatsSummary
              items={[
                { label: t("common.mode"), value: describeSessionDelivery(playback).label },
                { label: t("common.picture"), value: drawn },
                { label: t("common.status"), value: status },
                {
                  label: t("common.position"),
                  value: running === null ? null : formatDuration(running),
                },
                {
                  label: t("tv.player.streamStats.bufferedAhead"),
                  value:
                    health === null ? null : <StatsSeconds value={health.bufferedAheadSeconds} />,
                },
                {
                  label: t("screens.observabilityPage.jobTraceDialog.started"),
                  value: new Date(playback.startedAt).toLocaleTimeString(),
                },
              ]}
            />
          )}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <StatsCard name="Viewer">
              <StatsFact name="Viewer" value={nameOfSession(session)} />
              <StatsFact name={t("common.device")} value={names.device} />
              <StatsFact name={t("common.browserOrApp")} value={names.client} />
              <StatsFact name="User agent" value={session.userAgent} isCode />
            </StatsCard>

            <StatsCard name="Session">
              <StatsFact
                name="Delivery"
                value={playback === null ? null : describeSessionDelivery(playback).detail}
              />
              <StatsFact
                name={t("screens.adminArea.sessionStatsDialog.graphicsDevice")}
                value={
                  playback?.hardware === null || playback?.hardware === undefined
                    ? null
                    : describeSessionHardware(playback.hardware)
                }
              />
              <StatsFact
                name="Reused"
                value={playback === null ? null : describeTranscodeReuse(playback.reuse)}
              />
            </StatsCard>
          </div>

          {plan === null ? null : (
            <StatsCard name="Plan">
              <PlanAxis
                name="Container"
                kind={plan.container.kind}
                reason={translateMessage(plan.container.reason.detail)}
              />
              <PlanAxis
                name="Video"
                kind={plan.video.kind}
                reason={translateMessage(plan.video.reason.detail)}
                ceiling={
                  plan.video.kind === "passthrough"
                    ? null
                    : t("screens.videoPlayer.streamStats.widthByHeightAtKbps", {
                        width: plan.video.maxWidth.toString(),
                        height: plan.video.maxHeight.toString(),
                        kbps: plan.video.maxBitrateKbps.toString(),
                      })
                }
              />
              <PlanAxis
                name="Audio"
                kind={plan.audio.kind}
                reason={translateMessage(plan.audio.reason.detail)}
                ceiling={
                  plan.audio.kind === "passthrough"
                    ? null
                    : t("common.valueKbps", { value: plan.audio.maxBitrateKbps.toString() })
                }
              />
              <PlanAxis
                name="Subtitles"
                kind={plan.subtitles.kind}
                reason={translateMessage(plan.subtitles.reason.detail)}
              />
            </StatsCard>
          )}

          {playback === null ? null : (
            <StatsCard name="Playback">
              <StatsFact
                name="Position"
                value={
                  health === null || running === null
                    ? t("screens.adminArea.sessionStatsDialog.notReportedYet")
                    : `${formatDuration(running)} / ${formatDuration(health.durationSeconds)}`
                }
              />
              <StatsFact
                name="Buffered ahead"
                value={
                  health === null ? null : <StatsSeconds value={health.bufferedAheadSeconds} />
                }
              />
              <StatsFact
                name="Drawn at"
                value={
                  health === null
                    ? null
                    : (drawn ?? t("screens.adminArea.sessionStatsDialog.nothingDecodedYet"))
                }
              />
              <StatsFact name="Media" value={playback.mediaId} isCode />
              <StatsFact name="Client" value={session.clientId} isCode />
            </StatsCard>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

SessionStatsDialog.displayName = "SessionStatsDialog";

export { SessionStatsDialog };
