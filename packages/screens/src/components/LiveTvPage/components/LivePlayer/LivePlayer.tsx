import { GuideOffsetMenu } from "@ValenceScreens/components/LiveTvPage/components/LivePlayer/components/GuideOffsetMenu/GuideOffsetMenu";
import { useWhatIMayDo } from "@ValenceClient/session/useWhatIMayDo";
import { useEffect, useMemo, useRef, useState } from "react";
import { History as HistoryIcon, Star as StarIcon } from "@keyline-icons/react";
import { Star as StarFilledIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { cn } from "@ValenceLabs/core/functions/cn";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { MediaPlayer } from "@ValenceLabs/core/components/MediaPlayer/MediaPlayer";
import { MEDIA_PLAYER_TIMES } from "@ValenceLabs/core/components/MediaPlayer/MEDIA_PLAYER_TIMES";
import { watchLiveChannel } from "@ValenceClient/live/watchLiveChannel";
import { watchLiveRecording } from "@ValenceClient/live/watchLiveRecording";
import { liveLeftJustNow } from "@ValenceClient/live/liveLeftJustNow";
import { rememberLiveLeft } from "@ValenceClient/live/rememberLiveLeft";
import { liveClockTime } from "@ValenceClient/live/liveClockTime";
import { channelTagsOf } from "@ValenceClient/live/channelTagsOf";
import { attachShaka } from "@ValenceScreens/playback/attachShaka";
import { t } from "@ValenceI18n/t";
import { recoverTheLiveStream } from "@ValenceClient/live/recoverTheLiveStream";
import { seekInARecording } from "@ValenceClient/live/seekInARecording";
import { LIVE_STALLS_AFTER_MS } from "@ValenceClient/live/LIVE_STALLS_AFTER_MS";
import type { Recoveries } from "@ValenceClient/playback/recoverOrGiveUp";
import type { LiveLeaving } from "@ValenceContracts/schemas/LiveTv";
import type { LivePlayerProps } from "@ValenceScreens/components/LiveTvPage/components/LivePlayer/LivePlayer.types";

const GIVES_UP_AFTER_MS = 20_000;

const NETWORK = 1;

const MANIFEST = 4;

/**
 * Plays one channel live, through the server, in the shared media player in its live form, with
 * how far through the programme on now it is in place of a timeline. A channel counts as playing
 * once pictures arrive, and one that sends none in a while says it could not be played rather
 * than staying black. Changing
 * channel stops the last one and starts the next. A channel that is a web page is shown in a frame
 * with its own player and controls in place of Valence's.
 *
 * An earlier programme being caught up on plays in the same place from its start, with a timeline
 * that can be sought through in place of the live one, and when it was on beneath. Whatever it
 * played last is named when it starts the next, so a provider that allows only one stream at once
 * gives that stream to the next channel rather than refusing it.
 *
 * @param channel - The channel.
 * @param onNow - What is on it now, where the guide knows.
 * @param upNext - What follows, where the guide knows.
 * @param now - The time now, in milliseconds.
 * @param onToggleFavourite - Told to keep the channel, or stop.
 * @param recording - The earlier programme being caught up on, or nothing to play the channel live.
 * @param onCatchUp - Told to show the channel's earlier programmes, for one that keeps them.
 * @param className - Extra classes for the page's own layout.
 */
const LivePlayer = ({
  channel,
  onNow,
  upNext = null,
  now,
  onToggleFavourite,
  recording = null,
  onCatchUp,
  className,
}: LivePlayerProps) => {
  const { mayAdminister } = useWhatIMayDo();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [state, setState] = useState<"starting" | "playing" | "failed">("starting");
  const [why, setWhy] = useState<string | null>(null);
  const [embedUrl, setEmbedUrl] = useState<string | null>(null);
  const [played, setPlayed] = useState(0);
  const [leftJustNow] = useState(liveLeftJustNow);
  const lastPlayed = useRef<LiveLeaving | null>(leftJustNow);
  const [tunedAgain, setTunedAgain] = useState(0);
  const [startedPartWay, setStartedPartWay] = useState<{
    channelId: string;
    startsAt: string;
    from: number;
  } | null>(null);
  const from =
    recording !== null &&
    startedPartWay?.channelId === channel.id &&
    startedPartWay.startsAt === recording.startsAt
      ? startedPartWay.from
      : 0;
  const asked = useMemo(
    () =>
      recording === null || from === 0
        ? recording
        : {
            ...recording,
            startsAt: new Date(Date.parse(recording.startsAt) + from * 1000).toISOString(),
          },
    [recording, from],
  );
  const recoveries = useRef<Recoveries>({});
  const resumeAt = useRef(0);

  useEffect(
    () => () => {
      if (lastPlayed.current !== null) {
        rememberLiveLeft(lastPlayed.current);
      }
    },
    [],
  );

  useEffect(() => {
    resumeAt.current = 0;
  }, [channel.id, recording]);

  useEffect(() => {
    const element = videoRef.current;
    const life: {
      isGone: boolean;
      hasPlayed: boolean;
      detach: (() => Promise<void>) | null;
      stopRecovering: (() => void) | null;
    } = {
      isGone: false,
      hasPlayed: false,
      detach: null,
      stopRecovering: null,
    };
    const hasLeft = () => life.isGone;
    const fail = (reason: string) => {
      if (hasLeft()) {
        return;
      }

      setWhy(reason);
      setState("failed");
    };
    const givingUp = setTimeout(() => {
      if (element === null || element.readyState < 3) {
        fail(t("screens.liveTvPage.itSentNoPictures"));
      }
    }, GIVES_UP_AFTER_MS);
    const stall: { timer: ReturnType<typeof setTimeout> | null } = { timer: null };
    const stopWaitingForIt = () => {
      if (stall.timer !== null) {
        clearTimeout(stall.timer);
        stall.timer = null;
      }
    };
    const noticePlaying = () => {
      stopWaitingForIt();
      life.hasPlayed = true;
      setState("playing");
    };
    const noticeWaiting = () => {
      if (life.hasPlayed && stall.timer === null) {
        stall.timer = setTimeout(() => {
          stall.timer = null;
          lose();
        }, LIVE_STALLS_AFTER_MS);
      }
    };
    const lose = () => {
      if (hasLeft() || life.stopRecovering !== null) {
        return;
      }

      resumeAt.current = recording === null ? 0 : (element?.currentTime ?? 0);
      setState("starting");
      void life.detach?.();
      life.detach = null;
      life.stopRecovering = recoverTheLiveStream({
        recoveries: recoveries.current,
        onTuneAgain: (next) => {
          recoveries.current = next;
          setTunedAgain((times) => times + 1);
        },
        onGaveUp: () => {
          fail(t("screens.liveTvPage.thatChannelCouldNotBePlayed"));
        },
      });
    };
    const noticeTime = () => {
      if (element !== null) {
        setPlayed(element.currentTime);
      }
    };

    setState("starting");
    setWhy(null);
    setEmbedUrl(null);
    setPlayed(0);
    element?.addEventListener("playing", noticePlaying);
    element?.addEventListener("waiting", noticeWaiting);
    element?.addEventListener("timeupdate", noticeTime);

    const leaving = lastPlayed.current;

    lastPlayed.current =
      recording === null
        ? { channelId: channel.id }
        : {
            channelId: channel.id,
            startsAt: (asked ?? recording).startsAt,
            endsAt: recording.endsAt,
          };

    void (
      recording === null
        ? watchLiveChannel(channel.id, leaving)
        : watchLiveRecording(channel.id, asked ?? recording, leaving)
    ).then(async (sent) => {
      if (hasLeft() || element === null) {
        return;
      }

      if (sent.value === null) {
        fail(sent.refusal?.message ?? t("error.live.thatChannelCouldNotBeStarted"));

        return;
      }

      if ("embedUrl" in sent.value) {
        clearTimeout(givingUp);
        setEmbedUrl(sent.value.embedUrl);
        setState("playing");

        return;
      }

      const attached = await attachShaka({
        element,
        manifestUrl: sent.value.manifestUrl,
        isSomeoneElses: true,
        onFault: (fault) => {
          if (life.hasPlayed) {
            lose();

            return;
          }

          fail(
            fault.httpStatus === 404 || fault.httpStatus === 410
              ? t("screens.liveTvPage.itIsNotBroadcastingNow")
              : fault.httpStatus === 401 || fault.httpStatus === 403 || fault.httpStatus === 451
                ? t("error.live.theBroadcasterRefusedIt")
                : fault.category === NETWORK
                  ? t("screens.liveTvPage.itStoppedAnswering")
                  : fault.category === MANIFEST
                    ? t("screens.liveTvPage.itsDescriptionCannotBeRead")
                    : t("screens.liveTvPage.yourBrowserCannotPlayIt"),
          );
        },
      }).catch(() => null);

      if (attached === null) {
        fail(t("screens.liveTvPage.yourBrowserCannotPlayIt"));

        return;
      }

      if (hasLeft()) {
        void attached.detach();

        return;
      }

      life.detach = attached.detach;
      void element
        .play()
        .catch(() => {
          element.muted = true;

          return element.play();
        })
        .catch(() => undefined);

      if (resumeAt.current > 0) {
        element.currentTime = resumeAt.current;
        resumeAt.current = 0;
      }
    });

    return () => {
      life.isGone = true;
      life.stopRecovering?.();
      clearTimeout(givingUp);
      stopWaitingForIt();
      element?.removeEventListener("playing", noticePlaying);
      element?.removeEventListener("waiting", noticeWaiting);
      element?.removeEventListener("timeupdate", noticeTime);
      void life.detach?.();
    };
  }, [channel.id, recording, asked, tunedAgain]);

  const shown = recording ?? onNow;
  const startsAt = shown === null ? null : Date.parse(shown.startsAt);
  const endsAt = shown === null ? null : Date.parse(shown.endsAt);
  const name = channelTagsOf(channel.name).name;
  const detail =
    shown === null
      ? null
      : [
          name,
          `${liveClockTime(shown.startsAt)} – ${liveClockTime(shown.endsAt)}`,
          upNext === null || recording !== null
            ? null
            : t("screens.liveTvPage.nextTimeTitle", {
                time: liveClockTime(upNext.startsAt),
                title: upNext.title,
              }),
        ]
          .filter((part) => part !== null)
          .join(" · ");
  const seekTo = (seconds: number) => {
    const element = videoRef.current;

    if (recording === null || element === null) {
      return;
    }

    const seek = seekInARecording({
      to: seconds,
      from,
      made: element.seekable.length === 0 ? 0 : element.seekable.end(element.seekable.length - 1),
      runsFor: (Date.parse(recording.endsAt) - Date.parse(recording.startsAt)) / 1000,
    });

    if (seek.kind === "within") {
      element.currentTime = seek.to;

      return;
    }

    resumeAt.current = seek.to;
    setStartedPartWay({ channelId: channel.id, startsAt: recording.startsAt, from: seek.from });
    setTunedAgain((times) => times + 1);
  };

  return (
    <MediaPlayer
      label={shown?.title ?? name}
      {...(detail === null ? {} : { detail })}
      videoRef={videoRef}
      isLive={recording === null}
      live={
        recording !== null || startsAt === null || endsAt === null
          ? null
          : { startsAt, endsAt, now }
      }
      isWaiting={state === "starting"}
      isDisabled={state !== "playing"}
      embedSrc={embedUrl}
      timeline={
        recording === null || startsAt === null || endsAt === null
          ? null
          : { position: from + played, duration: (endsAt - startsAt) / 1000, onSeek: seekTo }
      }
      cover={
        state === "failed" ? (
          <ErrorState
            size="section"
            title={t("screens.liveTvPage.thatChannelCouldNotBePlayed")}
            {...(why === null ? {} : { detail: why })}
            tryAgainLabel={t("common.tryAgain")}
            onTryAgain={() => {
              setState("starting");
              setTunedAgain((times) => times + 1);
            }}
          />
        ) : null
      }
      actions={
        <>
          {onCatchUp === undefined ? null : (
            <Button
              variant="ghost"
              size="lg"
              shape="pill"
              icon={HistoryIcon}
              label={t("screens.liveTvPage.catchUp")}
              onClick={onCatchUp}
            />
          )}
          {mayAdminister ? <GuideOffsetMenu channel={channel} /> : null}
          <Button
            variant="ghost"
            size="lg"
            shape="pill"
            icon={channel.isFavourite ? StarFilledIcon : StarIcon}
            pressed={channel.isFavourite}
            label={
              channel.isFavourite
                ? t("screens.liveTvPage.stopKeepingName", { name: channel.name })
                : t("screens.liveTvPage.keepName", { name: channel.name })
            }
            onClick={onToggleFavourite}
          />
        </>
      }
      playLabel={t("common.play")}
      pauseLabel={t("common.pause")}
      muteLabel={t("common.mute")}
      unmuteLabel={t("common.unmute")}
      volumeLabel={t("common.volume")}
      seekLabel={t("common.moveThroughTitle", { title: shown?.title ?? name })}
      backLabel={t("screens.videoPlayer.playerControls.backSKIPSECONDSSeconds", {
        SKIP_SECONDS: MEDIA_PLAYER_TIMES.jump,
      })}
      aheadLabel={t("screens.videoPlayer.playerControls.forwardSKIPSECONDSSeconds", {
        SKIP_SECONDS: MEDIA_PLAYER_TIMES.jump,
      })}
      fullScreenLabel={t("screens.readerChrome.fillTheScreen")}
      leaveFullScreenLabel={t("screens.readerChrome.leaveFullScreen")}
      liveLabel={t("common.live")}
      loadingLabel={t("screens.liveTvPage.tuningInName", { name: channel.name })}
      programmeLabel={t("screens.liveTvPage.howFarThrough")}
      showRemainingLabel={t("screens.videoPlayer.playerControls.showTheTimeRemaining")}
      showPlayedLabel={t("screens.videoPlayer.playerControls.showTheTimePlayed")}
      timeLeftLabel={(minutes) => t("screens.podcasts.minutesLeft", { minutes })}
      className={cn("rounded-[calc(32px*var(--round))]", className)}
    />
  );
};

LivePlayer.displayName = "LivePlayer";

export { LivePlayer };
