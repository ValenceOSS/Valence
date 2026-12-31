import { describe, expect, it, vi } from "vitest";
import { createPreviewPlayer } from "@ValenceClient/music/createPreviewPlayer";
import type { PreviewAudio } from "@ValenceClient/music/PreviewAudio";

const anAudio = () => {
  const heard = new Map<string, () => void>();
  const audio: PreviewAudio = {
    src: "",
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

const aPlayer = (isPlaying: boolean) => {
  const listeners = new Set<() => void>();
  const state = { isPlaying };
  const tell = () => {
    listeners.forEach((listener) => {
      listener();
    });
  };
  const player = {
    read: vi.fn(() => ({ isPlaying: state.isPlaying })),
    subscribe: vi.fn((listener: () => void) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    }),
    pause: vi.fn(() => {
      state.isPlaying = false;
      tell();
    }),
    resume: vi.fn(() => {
      state.isPlaying = true;
      tell();
    }),
  };

  return {
    player,
    listening: () => listeners.size,
    start: () => {
      state.isPlaying = true;
      tell();
    },
  };
};

describe("createPreviewPlayer", () => {
  it("pauses the music for a preview and carries it on when the preview ends", () => {
    const { audio, say } = anAudio();
    const music = aPlayer(true);
    const previews = createPreviewPlayer(audio, () => [music.player]);

    previews.toggle("/preview/a");

    expect(music.player.pause).toHaveBeenCalled();
    expect(audio.src).toBe("/preview/a");

    audio.currentTime = 12;
    audio.duration = 30;
    say("timeupdate");

    expect(previews.read()).toMatchObject({
      isPlaying: true,
      positionSeconds: 12,
      durationSeconds: 30,
    });

    say("ended");

    expect(previews.read().src).toBeNull();
    expect(music.player.resume).toHaveBeenCalledTimes(1);
  });

  it("pauses a book that is playing and carries only that on, leaving paused music alone", () => {
    const { audio } = anAudio();
    const music = aPlayer(false);
    const book = aPlayer(true);
    const previews = createPreviewPlayer(audio, () => [music.player, book.player]);

    previews.toggle("/preview/a");
    previews.stop();

    expect(book.player.pause).toHaveBeenCalled();
    expect(book.player.resume).toHaveBeenCalledTimes(1);
    expect(music.player.pause).not.toHaveBeenCalled();
    expect(music.player.resume).not.toHaveBeenCalled();
  });

  it("stops a preview pressed again", () => {
    const { audio } = anAudio();
    const previews = createPreviewPlayer(audio, () => []);

    previews.toggle("/preview/a");
    previews.toggle("/preview/a");

    expect(audio.pause).toHaveBeenCalled();
    expect(previews.read().src).toBeNull();
  });

  it("moves from one preview to another and carries the music on only once both are done", () => {
    const { audio } = anAudio();
    const music = aPlayer(true);
    const previews = createPreviewPlayer(audio, () => [music.player]);

    previews.toggle("/preview/a");
    previews.toggle("/preview/b");

    expect(audio.src).toBe("/preview/b");
    expect(music.player.resume).not.toHaveBeenCalled();

    previews.stop();

    expect(music.player.resume).toHaveBeenCalledTimes(1);
  });

  it("gives way to music or a book started while a preview plays, without pausing it again", () => {
    const { audio } = anAudio();
    const book = aPlayer(false);
    const previews = createPreviewPlayer(audio, () => [book.player]);

    previews.toggle("/preview/a");
    book.start();

    expect(previews.read().src).toBeNull();
    expect(audio.pause).toHaveBeenCalled();
    expect(book.player.pause).not.toHaveBeenCalled();
    expect(book.listening()).toBe(0);
  });

  it("keeps playing while the music it paused still says it plays", () => {
    const { audio } = anAudio();
    const music = aPlayer(true);

    music.player.pause.mockImplementation(() => undefined);

    const previews = createPreviewPlayer(audio, () => [music.player]);

    previews.toggle("/preview/a");
    music.start();

    expect(previews.read().src).toBe("/preview/a");
  });

  it("pauses the players there are when each preview starts", () => {
    const { audio } = anAudio();
    const first = aPlayer(true);
    const second = aPlayer(true);
    let now = first;
    const previews = createPreviewPlayer(audio, () => [now.player]);

    previews.toggle("/preview/a");
    previews.stop();
    now = second;
    previews.toggle("/preview/a");

    expect(second.player.pause).toHaveBeenCalled();
    expect(first.listening()).toBe(0);
  });

  it("stops a preview that cannot play, and carries the music on", async () => {
    const { audio } = anAudio();
    const music = aPlayer(true);

    audio.play = vi.fn(async () => Promise.reject(new Error("cannot")));

    const previews = createPreviewPlayer(audio, () => [music.player]);

    previews.toggle("/preview/a");
    await vi.waitFor(() => {
      expect(previews.read().src).toBeNull();
    });
    expect(music.player.resume).toHaveBeenCalled();
  });
});
