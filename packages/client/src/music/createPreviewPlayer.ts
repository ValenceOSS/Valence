import type { PreviewAudio } from "@ValenceClient/music/PreviewAudio";

type PreviewState = {
  src: string | null;
  isPlaying: boolean;
  positionSeconds: number;
  durationSeconds: number;
};

type PreviewPlayer = {
  read: () => PreviewState;
  subscribe: (listener: () => void) => () => void;
  toggle: (src: string) => void;
  stop: () => void;
};

type HeldPlayer = {
  read: () => { isPlaying: boolean };
  subscribe: (listener: () => void) => () => void;
  pause: () => void;
  resume: () => void;
};

const STILL: PreviewState = { src: null, isPlaying: false, positionSeconds: 0, durationSeconds: 0 };

/**
 * Plays short song previews in place of whatever else is playing for as long as they last: starting
 * one pauses the music or the book that was playing, and stopping it, or its end, carries that on
 * from where it was. Only one plays at a time, pressing it again stops it, and music or a book
 * started meanwhile ends it without being paused for it again; one still saying it plays as it
 * pauses for the preview does not. A preview never goes into a queue or a history.
 *
 * @param audio - What a preview plays through, apart from everything else's audio.
 * @param players - The players a preview pauses, asked for afresh for each one, since a player may
 *   be made again between them.
 * @returns The preview player.
 */
const createPreviewPlayer = (
  audio: PreviewAudio,
  players: () => readonly HeldPlayer[],
): PreviewPlayer => {
  const listeners = new Set<() => void>();
  let state = STILL;
  let held: HeldPlayer[] = [];
  let unwatch: (() => void)[] = [];

  const change = (next: Partial<PreviewState>) => {
    state = { ...state, ...next };
    listeners.forEach((listener) => {
      listener();
    });
  };

  const stop = (isCarriedOn = true) => {
    if (state.src === null) {
      return;
    }

    audio.pause();
    unwatch.forEach((stopWatching) => {
      stopWatching();
    });
    unwatch = [];
    change(STILL);

    const carriedOn = held;

    held = [];

    if (isCarriedOn) {
      carriedOn.forEach((player) => {
        player.resume();
      });
    }
  };

  const watch = (player: HeldPlayer) => {
    let wasPlaying = player.read().isPlaying;

    return player.subscribe(() => {
      const isPlaying = player.read().isPlaying;

      if (isPlaying && !wasPlaying) {
        stop(false);
      }

      wasPlaying = isPlaying;
    });
  };

  const follow = () => {
    if (state.src !== null) {
      change({
        isPlaying: !audio.paused,
        positionSeconds: Number.isFinite(audio.currentTime) ? audio.currentTime : 0,
        durationSeconds: Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0,
      });
    }
  };

  audio.addEventListener("timeupdate", follow);
  audio.addEventListener("playing", follow);
  audio.addEventListener("durationchange", follow);
  audio.addEventListener("ended", () => {
    stop();
  });
  audio.addEventListener("error", () => {
    stop();
  });

  return {
    read: () => state,
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    toggle: (src) => {
      if (state.src === src) {
        stop();

        return;
      }

      if (state.src === null) {
        const all = players();

        held = all.filter((player) => player.read().isPlaying);
        held.forEach((player) => {
          player.pause();
        });
        unwatch = all.map(watch);
      }

      change({ src, isPlaying: false, positionSeconds: 0, durationSeconds: 0 });
      audio.src = src;
      audio.currentTime = 0;
      void audio.play().catch(() => {
        if (state.src === src) {
          stop();
        }
      });
    },
    stop: () => {
      stop();
    },
  };
};

export type { HeldPlayer, PreviewPlayer, PreviewState };

export { createPreviewPlayer };
