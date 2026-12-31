import { useEffect, useRef } from "react";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { VideoSurfaceProps } from "@ValenceLabs/core/components/VideoSurface/VideoSurface.types";

const HAS_FUTURE_DATA = 3;

/**
 * The one place a `<video>` element is written. Owns the element and its events and nothing else —
 * no controls, no chrome, no session handling — so the player above it can be rebuilt without the
 * picture ever being torn down and remounted.
 *
 * @param src - What to play, where it is a file that can simply be named. A stream is attached to
 *   the element by the player driving it instead, because a playlist is assembled rather than
 *   pointed at — but a file already on the disk needs none of that and is only an address.
 * @param label - What is playing, read out to anybody who cannot see it.
 * @param videoRef - A handle on the element, for the player that drives it.
 * @param poster - A frame to show before playback starts.
 * @param textTrack - The subtitle track to attach, where one is selected.
 * @param isDrawnElsewhere - Whether somebody above is drawing the subtitles. The track is still
 *   attached and still loaded, because a picture-in-picture window has no text tracks of its own and
 *   reads its lines from these — it is only the drawing that is somebody else's. An iPhone's browser
 *   cannot take the page full screen, only hand the film to the system's own player, which draws
 *   nothing of the page's; so while that player has it, the track is shown by the element after all.
 * @param onTimeUpdate - Told the position as it moves.
 * @param onDurationChange - Told the length once the file says what it is.
 * @param onPlayingChange - Told when playback starts or stops.
 * @param onBufferingChange - Told when the picture is waiting for data and when it has some again.
 *   A download going quiet is not waiting: the picture plays on from what it holds, so only the
 *   picture stopping counts, and it counts as over the moment the picture moves again.
 * @param onEnded - Told when the file reaches its end.
 * @param loops - Whether to start again at the end, for a preview rather than a film.
 * @param className - Extra classes for the caller's own layout.
 */
const VideoSurface = ({
  label,
  src,
  videoRef,
  poster,
  className,
  textTrack,
  onTimeUpdate,
  onDurationChange,
  onPlayingChange,
  onBufferingChange,
  onEnded,
  loops = false,
  isDrawnElsewhere = false,
}: VideoSurfaceProps) => {
  const trackId = textTrack?.id ?? null;
  const trackRef = useRef<HTMLTrackElement>(null);
  const lastTimeRef = useRef<number | null>(null);
  const isWithTheSystemRef = useRef(false);

  useEffect(() => {
    const element = videoRef.current;

    if (element === null) {
      return;
    }

    const show = () => {
      for (const track of Array.from(element.textTracks)) {
        track.mode = "disabled";
      }

      const own = trackRef.current?.track;

      if (own !== undefined && trackId !== null) {
        own.mode = isDrawnElsewhere && !isWithTheSystemRef.current ? "hidden" : "showing";
      }
    };

    const handOver = () => {
      isWithTheSystemRef.current = true;
      show();
    };

    const takeBack = () => {
      isWithTheSystemRef.current = false;
      show();
    };

    show();

    element.textTracks.addEventListener("addtrack", show);
    element.addEventListener("webkitbeginfullscreen", handOver);
    element.addEventListener("webkitendfullscreen", takeBack);

    return () => {
      element.textTracks.removeEventListener("addtrack", show);
      element.removeEventListener("webkitbeginfullscreen", handOver);
      element.removeEventListener("webkitendfullscreen", takeBack);
    };
  }, [videoRef, trackId, isDrawnElsewhere]);

  return (
    <video
      ref={videoRef}
      aria-label={label}
      playsInline
      {...(src === undefined ? {} : { src })}
      loop={loops}
      {...(poster === undefined ? {} : { poster })}
      className={cn("w-full bg-void", className)}
      onTimeUpdate={(event) => {
        const element = event.currentTarget;

        const hasMoved = lastTimeRef.current !== null && element.currentTime > lastTimeRef.current;

        lastTimeRef.current = element.currentTime;
        onTimeUpdate?.(element.currentTime);

        if (
          !element.paused &&
          !element.seeking &&
          (hasMoved || element.readyState >= HAS_FUTURE_DATA)
        ) {
          onBufferingChange?.(false);
        }
      }}
      onDurationChange={(event) => {
        onDurationChange?.(event.currentTarget.duration);
      }}
      onEnded={() => {
        onPlayingChange?.(false);
        onEnded?.();
      }}
      onPlay={() => {
        onPlayingChange?.(true);
      }}
      onPause={() => {
        onPlayingChange?.(false);
      }}
      onWaiting={() => {
        onBufferingChange?.(true);
      }}
      onSeeking={() => {
        onBufferingChange?.(true);
      }}
      onPlaying={() => {
        onBufferingChange?.(false);
      }}
      onCanPlay={() => {
        onBufferingChange?.(false);
      }}
      onSeeked={() => {
        onBufferingChange?.(false);
      }}
    >
      {textTrack === undefined ? null : (
        <track
          key={textTrack.id}
          ref={trackRef}
          kind="subtitles"
          default
          src={textTrack.src}
          label={textTrack.label}
          srcLang={textTrack.language}
        />
      )}
    </video>
  );
};

VideoSurface.displayName = "VideoSurface";

export { VideoSurface };
