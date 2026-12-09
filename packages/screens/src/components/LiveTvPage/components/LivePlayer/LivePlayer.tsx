import { GuideOffsetMenu } from './components/GuideOffsetMenu/GuideOffsetMenu';
import { useWhatIMayDo } from '@ValenceClient/session/useWhatIMayDo';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Star as StarIcon } from '@keyline-icons/react';
import { Play as PlayIcon, Star as StarFilledIcon } from '@keyline-icons/react/fill';
import { Button } from '@ValenceUI/Button';
import { EmbeddedVideo } from '@ValenceUI/EmbeddedVideo';
import { Icon } from '@ValenceUI/Icon';
import { Spinner } from '@ValenceUI/Spinner';
import { VideoSurface } from '@ValenceUI/VideoSurface';
import { cn } from '@ValenceUI/cn';
import { DEFAULT_CAPTION_STYLE } from '@ValenceClient/playback/captionStyle';
import { groupRecordingsByDay } from '@ValenceClient/live/groupRecordingsByDay';
import { watchLiveChannel } from '@ValenceClient/live/watchLiveChannel';
import { watchLiveRecording } from '@ValenceClient/live/watchLiveRecording';
import { liveLeftJustNow } from '@ValenceClient/live/liveLeftJustNow';
import { rememberLiveLeft } from '@ValenceClient/live/rememberLiveLeft';
import { liveClockTime } from '@ValenceClient/live/liveClockTime';
import { PlayerControls } from '@ValenceScreens/components/VideoPlayer/components/PlayerControls/PlayerControls';
import { ChannelTags } from '@ValenceScreens/components/LiveTvPage/components/ChannelTags/ChannelTags';
import { channelTagsOf } from '@ValenceClient/live/channelTagsOf';
import { attachShaka } from '@ValenceScreens/playback/attachShaka';
import { readLightsQuietly } from '@ValenceScreens/library/readLightsQuietly';
import { setLiveLights } from '@ValenceScreens/library/liveLights';
import { say } from '@ValenceI18n/say';
import { recoverTheLiveStream } from '@ValenceClient/live/recoverTheLiveStream';
import { seekInARecording } from '@ValenceClient/live/seekInARecording';
import { LIVE_STALLS_AFTER_MS } from '@ValenceClient/live/LIVE_STALLS_AFTER_MS';
import type { Recoveries } from '@ValenceClient/playback/recoverOrGiveUp';
import type { LiveLeaving } from '@ValenceContracts/schemas/LiveTv';
import type { LivePlayerProps } from './LivePlayer.types';

const GIVES_UP_AFTER_MS = 20_000;

const LOOKS_EVERY_MS = 200;

const NETWORK = 1;

const MANIFEST = 4;

/**
 * Plays one channel live, through the server, under the same controls as anything else Valence
 * plays — in their live form, with what is on now along the top in place of a timeline — and with
 * what is on now and next beneath it, and the page lit in the colours of the picture as it plays. A channel counts as playing once pictures arrive, and one
 * that sends none in a while says it could not be played rather than staying black. Changing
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
 * @param hasProxy - Whether streams this server is refused are tried through a proxy too.
 * @param recording - The earlier programme being caught up on, or nothing to play the channel live.
 * @param isWaiting - Whether it waits to be started rather than starting, so a page opened or
 *   reloaded does not take one of the provider's streams until somebody asks to watch.
 * @param onStart - Told when it is started from waiting.
 */
const LivePlayer = ({
  channel,
  onNow,
  upNext,
  now,
  onToggleFavourite,
  hasProxy = false,
  recording = null,
  isWaiting = false,
  onStart,
}: LivePlayerProps) => {
  const { mayAdminister } = useWhatIMayDo();
  const frameRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [state, setState] = useState<'starting' | 'playing' | 'failed'>('starting');
  const [why, setWhy] = useState<string | null>(null);
  const [embedUrl, setEmbedUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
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
    const noticeFullscreen = () => {
      setIsFullscreen(document.fullscreenElement === frameRef.current);
    };

    document.addEventListener('fullscreenchange', noticeFullscreen);

    return () => {
      document.removeEventListener('fullscreenchange', noticeFullscreen);
    };
  }, []);

  useEffect(() => {
    resumeAt.current = 0;
  }, [channel.id, recording]);

  useEffect(() => {
    if (isWaiting) {
      return undefined;
    }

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
      setState('failed');
    };
    const givingUp = setTimeout(() => {
      if (element === null || element.readyState < 3) {
        fail(say('screens.liveTvPage.itSentNoPictures'));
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
      setState('playing');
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
      setState('starting');
      void life.detach?.();
      life.detach = null;
      life.stopRecovering = recoverTheLiveStream({
        recoveries: recoveries.current,
        onTuneAgain: (next) => {
          recoveries.current = next;
          setTunedAgain((times) => times + 1);
        },
        onGaveUp: () => {
          fail(say('screens.liveTvPage.thatChannelCouldNotBePlayed'));
        },
      });
    };
    const noticeTime = () => {
      if (element !== null) {
        setPlayed(element.currentTime);
      }
    };

    setState('starting');
    setWhy(null);
    setEmbedUrl(null);
    setPlayed(0);
    element?.addEventListener('playing', noticePlaying);
    element?.addEventListener('waiting', noticeWaiting);
    element?.addEventListener('timeupdate', noticeTime);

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
        fail(sent.refusal?.message ?? say('error.live.thatChannelCouldNotBeStarted'));

        return;
      }

      if ('embedUrl' in sent.value) {
        clearTimeout(givingUp);
        setEmbedUrl(sent.value.embedUrl);
        setState('playing');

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
              ? say('screens.liveTvPage.itIsNotBroadcastingNow')
              : fault.httpStatus === 401 || fault.httpStatus === 403 || fault.httpStatus === 451
                ? say('error.live.theBroadcasterRefusedIt')
                : fault.category === NETWORK
                  ? say('screens.liveTvPage.itStoppedAnswering')
                  : fault.category === MANIFEST
                    ? say('screens.liveTvPage.itsDescriptionCannotBeRead')
                    : say('screens.liveTvPage.yourBrowserCannotPlayIt'),
          );
        },
      }).catch(() => null);

      if (attached === null) {
        fail(say('screens.liveTvPage.yourBrowserCannotPlayIt'));

        return;
      }

      if (hasLeft()) {
        void attached.detach();

        return;
      }

      life.detach = attached.detach;
      void element.play().catch(() => undefined);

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
      element?.removeEventListener('playing', noticePlaying);
      element?.removeEventListener('waiting', noticeWaiting);
      element?.removeEventListener('timeupdate', noticeTime);
      void life.detach?.();
    };
  }, [channel.id, recording, asked, tunedAgain, isWaiting]);

  useEffect(() => {
    let isReading = false;
    let isDisposed = false;

    const look = () => {
      const element = videoRef.current;

      if (element === null || element.readyState <= 1 || element.paused || isReading) {
        return;
      }

      isReading = true;

      void readLightsQuietly(element).then((found) => {
        isReading = false;

        if (!isDisposed && found.length > 0) {
          setLiveLights(found);
        }
      });
    };
    const timer = setInterval(look, LOOKS_EVERY_MS);

    return () => {
      isDisposed = true;
      clearInterval(timer);
      setLiveLights([]);
    };
  }, []);

  const shown = recording ?? onNow;
  const startsAt = shown === null ? null : Date.parse(shown.startsAt);
  const endsAt = shown === null ? null : Date.parse(shown.endsAt);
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

    if (seek.kind === 'within') {
      element.currentTime = seek.to;

      return;
    }

    resumeAt.current = seek.to;
    setStartedPartWay({ channelId: channel.id, startsAt: recording.startsAt, from: seek.from });
    setTunedAgain((times) => times + 1);
  };

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={frameRef}
        className="group relative aspect-video w-full overflow-hidden rounded-2xl bg-scrim"
      >
        <VideoSurface
          label={say('screens.liveTvPage.watchName', { name: channel.name })}
          videoRef={videoRef}
          className={cn('size-full', embedUrl === null ? null : 'hidden')}
          onPlayingChange={setIsPlaying}
        />

        {embedUrl === null ? null : (
          <EmbeddedVideo
            label={say('screens.liveTvPage.watchName', { name: channel.name })}
            src={embedUrl}
            className="absolute inset-0 size-full"
          />
        )}

        {isWaiting ? (
          <div className="absolute inset-0 flex items-center justify-center bg-scrim/60 p-6">
            <Button
              variant="confirm"
              size="lg"
              label={say('screens.liveTvPage.watchName', { name: channel.name })}
              onClick={onStart}
            >
              {say('screens.liveTvPage.watchName', { name: channel.name })}
              <Icon of={PlayIcon} size={18} />
            </Button>
          </div>
        ) : state === 'playing' ? null : (
          <div className="absolute inset-0 flex items-center justify-center bg-scrim/60 p-6 text-center text-sm text-on-scrim">
            {state === 'starting' ? (
              <Spinner label={say('screens.liveTvPage.tuningInName', { name: channel.name })} />
            ) : (
              <span className="flex max-w-md flex-col gap-1">
                <span className="font-medium">
                  {say('screens.liveTvPage.thatChannelCouldNotBePlayed')}
                </span>
                {why === null ? null : <span className="text-on-scrim/80">{why}</span>}
              </span>
            )}
          </div>
        )}

        <div
          hidden={embedUrl !== null}
          className={cn(
            'absolute inset-x-0 bottom-0 p-3 transition-opacity duration-[var(--duration-fast)] motion-reduce:transition-none',
            isPlaying
              ? 'opacity-0 focus-within:opacity-100 group-hover:opacity-100'
              : 'opacity-100',
          )}
        >
          <PlayerControls
            title={shown?.title ?? channel.name}
            isLive={recording === null}
            {...(recording !== null || onNow === null
              ? {}
              : {
                  liveDetail: `${liveClockTime(onNow.startsAt)} – ${liveClockTime(onNow.endsAt)}`,
                })}
            isPlaying={isPlaying}
            position={
              recording !== null ? from + played : startsAt === null ? 0 : (now - startsAt) / 1000
            }
            duration={startsAt === null || endsAt === null ? 0 : (endsAt - startsAt) / 1000}
            volume={volume}
            boost={1}
            isMuted={isMuted}
            isFullscreen={isFullscreen}
            isShowingStats={false}
            playbackRate={1}
            subtitleTracks={[]}
            selectedSubtitleId=""
            audioTracks={[]}
            selectedAudioIndex={null}
            availableQualitySteps={[]}
            selectedQuality="auto"
            isDisabled={state !== 'playing'}
            onTogglePlay={() => {
              const element = videoRef.current;

              if (element !== null) {
                void (element.paused ? element.play() : Promise.resolve(element.pause()));
              }
            }}
            onSeek={seekTo}
            onSkip={(seconds) => {
              seekTo(from + played + seconds);
            }}
            onPlaybackRateChange={() => undefined}
            onSubtitleChange={() => undefined}
            onAudioChange={() => undefined}
            onQualityChange={() => undefined}
            playingId={channel.id}
            isShowingRemaining={false}
            onToggleTimeDisplay={() => undefined}
            captionStyle={DEFAULT_CAPTION_STYLE}
            onCaptionStyleChange={() => undefined}
            onCaptionStyleReset={() => undefined}
            onVolumeChange={(next) => {
              const element = videoRef.current;

              setVolume(next);

              if (element !== null) {
                element.volume = next;
                element.muted = next === 0;
                setIsMuted(element.muted);
              }
            }}
            onBoostChange={() => undefined}
            onToggleMute={() => {
              const element = videoRef.current;

              if (element !== null) {
                element.muted = !element.muted;
                setIsMuted(element.muted);
              }
            }}
            onToggleFullscreen={() => {
              void (
                document.fullscreenElement === null
                  ? frameRef.current?.requestFullscreen()
                  : document.exitFullscreen()
              )?.catch(() => undefined);
            }}
            onToggleStats={() => undefined}
          />
        </div>
      </div>

      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex items-center gap-2 text-sm text-text-muted">
            {channel.number === null ? null : (
              <span className="tabular-nums">{channel.number}</span>
            )}
            <span className="truncate">{channelTagsOf(channel.name).name}</span>
            <ChannelTags channel={channel} hasProxy={hasProxy} />
          </span>
          <h1 className="truncate text-xl font-semibold text-text">
            {shown?.title ?? channelTagsOf(channel.name).name}
          </h1>
          {recording === null ? null : (
            <span className="text-xs text-text-muted">
              {say('screens.liveTvPage.dayStartToEnd', {
                day: groupRecordingsByDay([recording], now)[0]?.day ?? '',
                start: liveClockTime(recording.startsAt),
                end: liveClockTime(recording.endsAt),
              })}
            </span>
          )}
          {shown?.description === null || shown === null ? null : (
            <p className="line-clamp-2 text-sm text-text-muted">{shown.description}</p>
          )}
          {upNext === null || recording !== null ? null : (
            <span className="text-xs text-text-muted">
              {say('screens.liveTvPage.nextTimeTitle', {
                time: liveClockTime(upNext.startsAt),
                title: upNext.title,
              })}
            </span>
          )}
        </div>
        {mayAdminister ? <GuideOffsetMenu channel={channel} /> : null}
        <Button
          variant="subtle"
          size="sm"
          isIconOnly
          label={
            channel.isFavourite
              ? say('screens.liveTvPage.stopKeepingName', { name: channel.name })
              : say('screens.liveTvPage.keepName', { name: channel.name })
          }
          aria-pressed={channel.isFavourite}
          onClick={onToggleFavourite}
        >
          <Icon of={channel.isFavourite ? StarFilledIcon : StarIcon} size={16} />
        </Button>
      </div>
    </div>
  );
};

LivePlayer.displayName = 'LivePlayer';

export { LivePlayer };
