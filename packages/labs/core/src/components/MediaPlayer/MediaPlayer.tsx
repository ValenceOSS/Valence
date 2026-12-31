import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { EmbeddedVideo } from "@ValenceLabs/core/components/EmbeddedVideo/EmbeddedVideo";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { VideoSurface } from "@ValenceLabs/core/components/VideoSurface/VideoSurface";
import { assignRef } from "@ValenceLabs/core/functions/assignRef";
import { cn } from "@ValenceLabs/core/functions/cn";
import { MediaPlayerControls } from "@ValenceLabs/core/components/MediaPlayerControls/MediaPlayerControls";
import { MediaPlayerHeading } from "@ValenceLabs/core/components/MediaPlayerHeading/MediaPlayerHeading";
import { MEDIA_PLAYER_TIMES } from "@ValenceLabs/core/components/MediaPlayer/MEDIA_PLAYER_TIMES";
import { playTime } from "@ValenceLabs/core/components/MediaPlayer/playTime";
import type { MediaPlayerProps } from "@ValenceLabs/core/components/MediaPlayer/MediaPlayer.types";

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
  topActions,
  fills = false,
  onClose,
  closeLabel = "Back",
  notice,
  chapters = [],
  stretches = [],
  preview,
  captions,
  cue,
  corner,
  panel,
  holdsControls = false,
  onEnded,
  playLabel = "Play",
  pauseLabel = "Pause",
  muteLabel = "Mute",
  unmuteLabel = "Unmute",
  volumeLabel = "Volume",
  seekLabel = "Position",
  backLabel = `Back ${MEDIA_PLAYER_TIMES.jump.toString()} seconds`,
  aheadLabel = `Ahead ${MEDIA_PLAYER_TIMES.jump.toString()} seconds`,
  fullScreenLabel = "Full screen",
  leaveFullScreenLabel = "Leave full screen",
  liveLabel = "Live",
  loadingLabel = "Loading",
  programmeLabel = "Programme",
  showRemainingLabel = "Show the time left",
  showPlayedLabel = "Show the time played",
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
  const isShowingControls = !isPlaying || !isResting || holdsControls;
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
      " ": togglePlay,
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

    document.addEventListener("fullscreenchange", settle);

    return () => {
      document.removeEventListener("fullscreenchange", settle);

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

    element.addEventListener("volumechange", follow);

    return () => {
      element.removeEventListener("volumechange", follow);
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
      data-resting={isShowingControls ? undefined : ""}
      data-fills={fills ? "" : undefined}
      className={cn(
        "group/player relative isolate flex aspect-video w-full overflow-hidden rounded-xl data-fills:aspect-auto data-fills:size-full data-fills:rounded-none bg-void text-(--player-ink) outline-none [--color-primary:var(--player-ink)] [--color-ring:var(--player-ink-soft)] [--color-text:var(--player-ink)] [color-scheme:dark] focus-visible:ring-2 focus-visible:ring-ring data-resting:cursor-none",
        className,
      )}
    >
      <VideoSurface
        label={label}
        {...(src === undefined ? {} : { src })}
        {...(poster === undefined ? {} : { poster })}
        videoRef={video}
        className={cn("absolute inset-0 h-full object-contain", isEmbedded ? "hidden" : "")}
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
          data-over-picture={hasPicture ? "" : undefined}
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

      {captions === undefined ? null : (
        <div className="pointer-events-none absolute inset-x-0 bottom-8 z-5 flex justify-center px-6 [transition:translate_0.3s_cubic-bezier(0.23,1,0.32,1)] -translate-y-24 group-data-resting/player:translate-y-0 motion-reduce:transition-none">
          {captions}
        </div>
      )}
      <MediaPlayerHeading
        label={label}
        isHidden={isCovered}
        {...(detail === undefined ? {} : { detail })}
        {...(notice === undefined ? {} : { notice })}
        {...(topActions === undefined ? {} : { actions: topActions })}
        {...(onClose === undefined ? {} : { onClose, closeLabel })}
      />
      {panel === undefined ? null : (
        <div className="absolute end-4 top-20 z-20 max-h-[calc(100%-12rem)] overflow-auto">
          {panel}
        </div>
      )}
      {cue === undefined && corner === undefined ? null : (
        <div className="absolute end-6 bottom-8 z-20 flex flex-col items-end gap-3 [transition:translate_0.3s_cubic-bezier(0.23,1,0.32,1)] -translate-y-24 group-data-resting/player:translate-y-0 motion-reduce:transition-none">
          {corner}
          {cue}
        </div>
      )}

      <MediaPlayerControls
        isShown={isShowingControls}
        isPlaying={isPlaying}
        isLive={isLive}
        live={live}
        position={position}
        duration={duration}
        volume={volume}
        isMuted={isMuted}
        isFullScreen={isFullScreen}
        isShowingRemaining={isShowingRemaining}
        chapters={chapters}
        stretches={stretches}
        {...(preview === undefined ? {} : { preview })}
        actions={actions}
        onTogglePlay={togglePlay}
        onSeek={seekTo}
        onVolumeChange={changeVolume}
        onToggleMute={toggleMute}
        onToggleFullScreen={toggleFullScreen}
        onToggleRemaining={() => {
          setIsShowingRemaining((was) => !was);
        }}
        labels={{
          play: playLabel,
          pause: pauseLabel,
          mute: muteLabel,
          unmute: unmuteLabel,
          volume: volumeLabel,
          seek: seekLabel,
          back: backLabel,
          ahead: aheadLabel,
          fullScreen: fullScreenLabel,
          leaveFullScreen: leaveFullScreenLabel,
          live: liveLabel,
          programme: programmeLabel,
          showRemaining: showRemainingLabel,
          showPlayed: showPlayedLabel,
        }}
        timeLeftLabel={timeLeftLabel}
        timeOf={timeOf}
      />
    </div>
  );
};
MediaPlayer.displayName = "MediaPlayer";

export { MediaPlayer };
