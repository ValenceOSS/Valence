import { describe, expect, it, vi } from 'vitest';
import { createPreviewPlayer } from './createPreviewPlayer';
import type { PreviewAudio } from './PreviewAudio';

const anAudio = () => {
  const heard = new Map<string, () => void>();
  const audio: PreviewAudio = {
    src: '',
    currentTime: 0,
    duration: Number.NaN,
    paused: true,
    play: vi.fn(async () => {
      audio.paused = false;

      return Promise.resolve();
    }),
    pause: vi.fn(() => {
      audio.paused = true;
    }),
    addEventListener: (type, listener) => {
      heard.set(type, listener);
    },
  };

  return { audio, say: (type: string) => heard.get(type)?.() };
};

const aMusicPlayer = (isPlaying: boolean) => {
  const listeners = new Set<() => void>();
  const state = { isPlaying };
  const music = {
    read: vi.fn(() => ({ isPlaying: state.isPlaying })),
    subscribe: vi.fn((listener: () => void) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    }),
    pause: vi.fn(() => {
      state.isPlaying = false;
      listeners.forEach((listener) => {
        listener();
      });
    }),
    resume: vi.fn(() => {
      state.isPlaying = true;
      listeners.forEach((listener) => {
        listener();
      });
    }),
  };

  return {
    music,
    startMusic: () => {
      state.isPlaying = true;
      listeners.forEach((listener) => {
        listener();
      });
    },
  };
};

describe('createPreviewPlayer', () => {
  it('pauses the music for a preview and carries it on when the preview ends', async () => {
    const { audio, say } = anAudio();
    const { music } = aMusicPlayer(true);
    const previews = createPreviewPlayer(audio, music);

    previews.toggle('/preview/a');
    await Promise.resolve();

    expect(music.pause).toHaveBeenCalled();
    expect(audio.src).toBe('/preview/a');
    expect(previews.read().src).toBe('/preview/a');

    audio.currentTime = 12;
    audio.duration = 30;
    say('timeupdate');

    expect(previews.read()).toMatchObject({
      isPlaying: true,
      positionSeconds: 12,
      durationSeconds: 30,
    });

    say('ended');

    expect(previews.read().src).toBeNull();
    expect(music.resume).toHaveBeenCalledTimes(1);
  });

  it('stops a preview pressed again, and leaves music alone that was not playing', () => {
    const { audio } = anAudio();
    const { music } = aMusicPlayer(false);
    const previews = createPreviewPlayer(audio, music);

    previews.toggle('/preview/a');
    previews.toggle('/preview/a');

    expect(audio.pause).toHaveBeenCalled();
    expect(previews.read().src).toBeNull();
    expect(music.pause).not.toHaveBeenCalled();
    expect(music.resume).not.toHaveBeenCalled();
  });

  it('moves from one preview to another and carries the music on only once both are done', () => {
    const { audio } = anAudio();
    const { music } = aMusicPlayer(true);
    const previews = createPreviewPlayer(audio, music);

    previews.toggle('/preview/a');
    previews.toggle('/preview/b');

    expect(audio.src).toBe('/preview/b');
    expect(music.resume).not.toHaveBeenCalled();

    previews.stop();

    expect(music.resume).toHaveBeenCalledTimes(1);
  });

  it('gives way to music started while a preview plays, without pausing it again', () => {
    const { audio } = anAudio();
    const { music, startMusic } = aMusicPlayer(false);
    const previews = createPreviewPlayer(audio, music);

    previews.toggle('/preview/a');
    startMusic();

    expect(previews.read().src).toBeNull();
    expect(audio.pause).toHaveBeenCalled();
    expect(music.pause).not.toHaveBeenCalled();
  });

  it('keeps playing while the music it paused still says it plays', () => {
    const { audio } = anAudio();
    const { music, startMusic } = aMusicPlayer(true);

    music.pause.mockImplementation(() => undefined);

    const previews = createPreviewPlayer(audio, music);

    previews.toggle('/preview/a');
    startMusic();

    expect(previews.read().src).toBe('/preview/a');
  });

  it('stops a preview that cannot play, and carries the music on', async () => {
    const { audio } = anAudio();
    const { music } = aMusicPlayer(true);

    audio.play = vi.fn(async () => Promise.reject(new Error('cannot')));

    const previews = createPreviewPlayer(audio, music);

    previews.toggle('/preview/a');
    await vi.waitFor(() => {
      expect(previews.read().src).toBeNull();
    });
    expect(music.resume).toHaveBeenCalled();
  });
});
