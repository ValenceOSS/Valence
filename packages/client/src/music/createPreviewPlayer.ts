import type { MusicPlayer } from './createMusicPlayer';
import type { PreviewAudio } from './PreviewAudio';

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

const STILL: PreviewState = { src: null, isPlaying: false, positionSeconds: 0, durationSeconds: 0 };

/**
 * Plays short song previews in place of the music for as long as they last: starting one pauses
 * whatever music is playing and stopping it, or its end, carries the music on from where it was.
 * Only one plays at a time, pressing it again stops it, and music started meanwhile ends it without
 * being paused for it again; music still saying it plays as it pauses for the preview does not. A preview never goes into the music's queue or its history.
 *
 * @param audio - What a preview plays through, apart from the music's own audio.
 * @param music - The music player it pauses and carries on.
 * @returns The preview player.
 */
const createPreviewPlayer = (
  audio: PreviewAudio,
  music: Pick<MusicPlayer, 'subscribe' | 'pause' | 'resume'> & {
    read: () => { isPlaying: boolean };
  },
): PreviewPlayer => {
  const listeners = new Set<() => void>();
  let state = STILL;
  let isMusicHeld = false;

  const change = (next: Partial<PreviewState>) => {
    state = { ...state, ...next };
    listeners.forEach((listener) => {
      listener();
    });
  };

  const stop = (isMusicCarriedOn = true) => {
    if (state.src === null) {
      return;
    }

    audio.pause();
    change(STILL);

    if (isMusicHeld) {
      isMusicHeld = false;

      if (isMusicCarriedOn) {
        music.resume();
      }
    }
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

  audio.addEventListener('timeupdate', follow);
  audio.addEventListener('playing', follow);
  audio.addEventListener('durationchange', follow);
  audio.addEventListener('ended', () => {
    stop();
  });
  audio.addEventListener('error', () => {
    stop();
  });

  let wasMusicPlaying = music.read().isPlaying;

  music.subscribe(() => {
    const isMusicPlaying = music.read().isPlaying;

    if (state.src !== null && isMusicPlaying && !wasMusicPlaying) {
      isMusicHeld = false;
      stop(false);
    }

    wasMusicPlaying = isMusicPlaying;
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

      if (music.read().isPlaying) {
        isMusicHeld = true;
        music.pause();
      }

      change({ src, isPlaying: false, positionSeconds: 0, durationSeconds: 0 });
      audio.src = src;
      audio.currentTime = 0;
      void audio.play().catch(() => {
        stop();
      });
    },
    stop: () => {
      stop();
    },
  };
};

export type { PreviewPlayer, PreviewState };

export { createPreviewPlayer };
