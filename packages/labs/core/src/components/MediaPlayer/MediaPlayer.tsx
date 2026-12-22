import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import {
  Maximize,
  Minimize,
  RotateCcw10s,
  RotateCw10s,
  Volume,
  VolumeOff,
} from '@keyline-icons/react';
import { Pause, Play } from '@keyline-icons/react/fill';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { EmbeddedVideo } from '@ValenceLabs/core/components/EmbeddedVideo/EmbeddedVideo';
import { Progress } from '@ValenceLabs/core/components/Progress/Progress';
import { minutesLeft } from '@ValenceLabs/core/components/ProgrammeGuide/minutesLeft';
import { Slider } from '@ValenceLabs/core/components/Slider/Slider';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { VideoSurface } from '@ValenceLabs/core/components/VideoSurface/VideoSurface';
import { assignRef } from '@ValenceLabs/core/functions/assignRef';
import { cn } from '@ValenceLabs/core/functions/cn';
import { MEDIA_PLAYER_TIMES } from './MEDIA_PLAYER_TIMES';
import { playTime } from './playTime';
import type { MediaPlayerProps } from './MediaPlayer.types';

/**
 * A player for anything that plays, films and episodes as well as live television: the picture,
 * what is playing across its top, and along its foot a bar to move through it, or for something
 * live, how far through the programme it is, over play, a jump either way, the sound, the time and
 * full screen.
 * The controls rest while it plays and the pointer is still, and come back when it moves; pressing
 * the picture plays or pauses it. Space or K plays and pauses, M mutes, F goes full screen, the
 * arrows jump and turn the sound up and down. The words come from the caller, in English unless
 * told otherwise.
 *
 * @param label - What is playing.
 * @param src - A file to play; a stream is attached by the caller through `videoRef` instead.
 * @param poster - A frame to show before it plays.
 * @param videoRef - A handle on the picture, for a caller that attaches a stream.
 * @param detail - A line under what is playing, such as the channel or the episode.
 * @param isLive - Whether it is live, with no bar to move through it.
 * @param live - The programme on, to show how far through it is.
 * @param isWaiting - Whether the caller is still getting it ready.
 * @param isDisabled - Whether it cannot be played or moved through yet, such as while tuning in.
 * @param cover - Something over the picture in place of its title and controls, such as what is on
 *   with a button to start watching, or why it could not be played.
 * @param embedSrc - A page to frame in place of the picture, for something only another site's
 *   player can play; that player brings its own controls.
 * @param timeline - Where it is and how long it is, and what to do to move through it, for a
 *   caller whose position is not the picture's own, such as a recording fetched part by part.
 * @param startsPlaying - Whether to play as soon as it can.
 * @param actions - Anything more, at the end of the controls.
 * @param onEnded - Told when it reaches its end.
 * @param timeLeftLabel - How the time left of a live programme is said.
 * @param timeOf - How a position is written.
 * @param className - Extra classes for the caller's own layout.
 */
const MediaPlayer = ({
  label,
  src,
  poster,
  videoRef,
  detail,
  isLive = false,
  live = null,
  isWaiting = false,
  isDisabled = false,
  cover,
  embedSrc,
  timeline,
  startsPlaying = false,
  actions,
  onEnded,
  playLabel = 'Play',
  pauseLabel = 'Pause',
  muteLabel = 'Mute',
  unmuteLabel = 'Unmute',
  volumeLabel = 'Volume',
  seekLabel = 'Position',
  backLabel = `Back ${MEDIA_PLAYER_TIMES.jump.toString()} seconds`,
  aheadLabel = `Ahead ${MEDIA_PLAYER_TIMES.jump.toString()} seconds`,
  fullScreenLabel = 'Full screen',
  leaveFullScreenLabel = 'Leave full screen',
  liveLabel = 'Live',
  loadingLabel = 'Loading',
  programmeLabel = 'Programme',
  showRemainingLabel = 'Show the time left',
  showPlayedLabel = 'Show the time played',
  timeLeftLabel = (minutes) => `${minutes.toString()} min left`,
  timeOf = playTime,
  className,
}: MediaPlayerProps) => {
  const video = useRef<HTMLVideoElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const resting = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasPicture, setHasPicture] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [ownPosition, setPosition] = useState(0);
  const [ownDuration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [isResting, setIsResting] = useState(false);
  const [isShowingRemaining, setIsShowingRemaining] = useState(false);
  const position = timeline?.position ?? ownPosition;
  const duration = timeline?.duration ?? ownDuration;
  const isShowingControls = !isPlaying || !isResting;
  const isEmbedded = embedSrc !== null && embedSrc !== undefined;
  const isCovered = cover !== null && cover !== undefined;

  const wake = () => {
    setIsResting(false);

    if (resting.current !== null) {
      clearTimeout(resting.current);
    }

    resting.current = setTimeout(() => {
      setIsResting(true);
    }, MEDIA_PLAYER_TIMES.restsAfter);
  };

  const togglePlay = () => {
    const element = video.current;

    if (element === null || isDisabled) {
      return;
    }

    if (element.paused) {
      void element.play().catch(() => undefined);
    } else {
      element.pause();
    }
  };

  const seekTo = (seconds: number) => {
    const element = video.current;

    if (element === null || isLive || isDisabled) {
      return;
    }

    const to = Math.min(Math.max(seconds, 0), duration || seconds);

    if (timeline !== null && timeline !== undefined) {
      timeline.onSeek(to);

      return;
    }

    element.currentTime = to;
    setPosition(to);
  };

  const changeVolume = (to: number) => {
    const level = Math.min(Math.max(to, 0), 1);

    setVolume(level);
    setIsMuted(level === 0);
  };

  const toggleMute = () => {
    setIsMuted((was) => !was);
  };

  const toggleFullScreen = () => {
    if (document.fullscreenElement === frame.current && frame.current !== null) {
      void document.exitFullscreen().catch(() => undefined);
    } else {
      void frame.current?.requestFullscreen().catch(() => undefined);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, () => void> = {
      ' ': togglePlay,
      k: togglePlay,
      m: toggleMute,
      f: toggleFullScreen,
      ArrowLeft: () => {
        seekTo(position - MEDIA_PLAYER_TIMES.jump);
      },
      ArrowRight: () => {
        seekTo(position + MEDIA_PLAYER_TIMES.jump);
      },
      ArrowUp: () => {
        changeVolume(volume + MEDIA_PLAYER_TIMES.volumeStep);
      },
      ArrowDown: () => {
        changeVolume(volume - MEDIA_PLAYER_TIMES.volumeStep);
      },
    };
    const action = keys[event.key];

    if (action === undefined || event.target !== event.currentTarget) {
      return;
    }

    event.preventDefault();
    action();
    wake();
  };

  useEffect(() => {
    const settle = () => {
      setIsFullScreen(
        document.fullscreenElement !== null && document.fullscreenElement === frame.current,
      );
    };

    document.addEventListener('fullscreenchange', settle);

    return () => {
      document.removeEventListener('fullscreenchange', settle);

      if (resting.current !== null) {
        clearTimeout(resting.current);
      }
    };
  }, []);

  useEffect(() => {
    assignRef(videoRef, video.current);

    return () => {
      assignRef(videoRef, null);
    };
  }, [videoRef]);

  useEffect(() => {
    const element = video.current;

    if (element !== null) {
      element.volume = volume;
      element.muted = isMuted;
    }
  }, [volume, isMuted]);

  useEffect(() => {
    const element = video.current;

    if (element === null) {
      return undefined;
    }

    const follow = () => {
      setIsMuted(element.muted);
    };

    element.addEventListener('volumechange', follow);

    return () => {
      element.removeEventListener('volumechange', follow);
    };
  }, []);

  useEffect(() => {
    if (startsPlaying && !isWaiting) {
      void video.current?.play().catch(() => undefined);
    }
  }, [startsPlaying, isWaiting, src]);

  return (
    <div
      ref={frame}
      role="region"
      aria-label={label}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerMove={wake}
      onPointerDown={wake}
      data-resting={isShowingControls ? undefined : ''}
      className={cn(
        'group/player relative isolate flex aspect-video w-full overflow-hidden rounded-xl bg-void text-(--player-ink) outline-none [--color-primary:var(--player-ink)] [--color-ring:var(--player-ink-soft)] [--color-text:var(--player-ink)] [color-scheme:dark] focus-visible:ring-2 focus-visible:ring-ring data-resting:cursor-none',
        className,
      )}
    >
      <VideoSurface
        label={label}
        {...(src === undefined ? {} : { src })}
        {...(poster === undefined ? {} : { poster })}
        videoRef={video}
        className={cn('absolute inset-0 h-full object-contain', isEmbedded ? 'hidden' : '')}
        onTimeUpdate={setPosition}
        onDurationChange={setDuration}
        onPlayingChange={(playing) => {
          setIsPlaying(playing);

          if (playing) {
            setHasPicture(true);
          }
        }}
        onBufferingChange={setIsBuffering}
        {...(onEnded === undefined ? {} : { onEnded })}
      />

      {isEmbedded ? (
        <EmbeddedVideo label={label} src={embedSrc} className="absolute inset-0 z-30 size-full" />
      ) : null}

      {isCovered ? (
        <div
          data-over-picture={hasPicture ? '' : undefined}
          className="absolute inset-0 z-20 flex items-center justify-center p-6 text-center data-over-picture:[background:var(--player-cover)]"
        >
          {cover}
        </div>
      ) : null}

      <Button
        variant="plain"
        morph={false}
        tooltip={false}
        aria-label={isPlaying ? pauseLabel : playLabel}
        onClick={() => {
          togglePlay();
          wake();
        }}
        className="absolute inset-0 z-0"
      />

      {isWaiting || isBuffering ? (
        <Spinner
          label={loadingLabel}
          size="lg"
          center="area"
          className="pointer-events-none z-10"
        />
      ) : null}

      <div
        hidden={isCovered}
        className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col px-6 pt-5 pb-12 [background:var(--player-scrim-top)] [transition:opacity_0.2s_cubic-bezier(0.23,1,0.32,1)] group-data-resting/player:opacity-0 motion-reduce:transition-none"
      >
        <p className="truncate text-lg leading-6 font-semibold">{label}</p>
        {detail === undefined ? null : (
          <p className="truncate text-sm text-(--player-ink-soft)">{detail}</p>
        )}
      </div>

      <div
        className={cn(
          'absolute inset-x-0 bottom-0 z-10 flex flex-col gap-1 px-4 pt-14 pb-3 [background:var(--player-scrim)] [transition:opacity_0.2s_cubic-bezier(0.23,1,0.32,1)] group-data-resting/player:opacity-0 motion-reduce:transition-none',
          isShowingControls ? '' : 'invisible',
        )}
      >
        {isLive ? (
          <div className="flex h-8 items-center gap-3 px-2">
            <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold tracking-wider uppercase">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-error [corner-shape:round] motion-safe:animate-pulse"
              />
              {liveLabel}
            </span>
            {live === null ? (
              <span className="flex-1" />
            ) : (
              <>
                <Progress
                  label={programmeLabel}
                  value={Math.min(
                    Math.max(live.now - live.startsAt, 0),
                    live.endsAt - live.startsAt,
                  )}
                  max={Math.max(live.endsAt - live.startsAt, 1)}
                  thin
                  full
                  className="min-w-0 flex-1"
                />
                <span className="shrink-0 text-sm text-(--player-ink-soft) tabular-nums">
                  {timeLeftLabel(minutesLeft(live.now, live.endsAt))}
                </span>
              </>
            )}
          </div>
        ) : (
          <Slider
            aria-label={seekLabel}
            tone="overlay"
            min={0}
            max={Math.max(duration, 1)}
            step={1}
            value={Math.min(position, Math.max(duration, 1))}
            valueLabel={timeOf}
            onValueChange={seekTo}
            className="px-2"
          />
        )}

        <div className="flex items-center gap-0.5 sm:gap-1">
          <Button
            variant="ghost"
            size="lg"
            shape="pill"
            icon={isPlaying ? Pause : Play}
            label={isPlaying ? pauseLabel : playLabel}
            onClick={togglePlay}
          />
          {isLive ? null : (
            <>
              <Button
                variant="ghost"
                size="lg"
                shape="pill"
                icon={RotateCcw10s}
                label={backLabel}
                onClick={() => {
                  seekTo(position - MEDIA_PLAYER_TIMES.jump);
                }}
              />
              <Button
                variant="ghost"
                size="lg"
                shape="pill"
                icon={RotateCw10s}
                label={aheadLabel}
                onClick={() => {
                  seekTo(position + MEDIA_PLAYER_TIMES.jump);
                }}
              />
            </>
          )}
          <div className="group/volume flex items-center">
            <Button
              variant="ghost"
              size="lg"
              shape="pill"
              icon={isMuted || volume === 0 ? VolumeOff : Volume}
              label={isMuted ? unmuteLabel : muteLabel}
              onClick={toggleMute}
            />
            <div className="grid grid-cols-[0fr] opacity-0 [transition:grid-template-columns_0.2s_cubic-bezier(0.23,1,0.32,1),opacity_0.2s_cubic-bezier(0.23,1,0.32,1)] group-focus-within/volume:grid-cols-[1fr] group-focus-within/volume:opacity-100 group-hover/volume:grid-cols-[1fr] group-hover/volume:opacity-100 motion-reduce:transition-none">
              <div className="min-w-0 overflow-hidden">
                <Slider
                  aria-label={volumeLabel}
                  tone="overlay"
                  slim
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  valueLabel={(level) => `${Math.round(level * 100).toString()}%`}
                  onValueChange={changeVolume}
                  className="w-24 px-2"
                />
              </div>
            </div>
          </div>
          {isLive ? null : (
            <Button
              variant="ghost"
              size="sm"
              shape="pill"
              morph={false}
              tooltip={false}
              aria-label={isShowingRemaining ? showPlayedLabel : showRemainingLabel}
              onClick={() => {
                setIsShowingRemaining((was) => !was);
              }}
              className="shrink-0 text-[0.8125rem] font-medium tabular-nums"
            >
              {isShowingRemaining
                ? `-${timeOf(Math.max(duration - position, 0))}`
                : timeOf(position)}
              <span className="text-(--player-ink-soft)">&nbsp;/ {timeOf(duration)}</span>
            </Button>
          )}
          <span className="flex-1" />
          {actions}
          <Button
            variant="ghost"
            size="lg"
            shape="pill"
            icon={isFullScreen ? Minimize : Maximize}
            label={isFullScreen ? leaveFullScreenLabel : fullScreenLabel}
            onClick={toggleFullScreen}
          />
        </div>
      </div>
    </div>
  );
};
MediaPlayer.displayName = 'MediaPlayer';

export { MediaPlayer };
