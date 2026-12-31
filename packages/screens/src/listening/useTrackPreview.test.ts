import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useTrackPreview } from "@ValenceScreens/listening/useTrackPreview";

const made = vi.hoisted((): { audio: HTMLAudioElement[] } => ({ audio: [] }));
const pausing = vi.hoisted(() => vi.fn());
const music = vi.hoisted(() => ({ read: () => ({ isPlaying: true }), pause: vi.fn() }));
const book = vi.hoisted(() => ({ read: () => ({ isPlaying: false }), pause: vi.fn() }));

vi.mock("@ValenceClient/music/theMusicPlayer", () => ({ theMusicPlayer: () => music }));
vi.mock("@ValenceClient/books/theAudiobookPlayer", () => ({ theAudiobookPlayer: () => book }));
vi.mock("@ValenceScreens/listening/theBrowsersListeningAudio", () => ({
  theBrowsersListeningAudio: () => {
    const audio = document.createElement("audio");

    vi.spyOn(audio, "play").mockResolvedValue();
    vi.spyOn(audio, "pause").mockImplementation(pausing);
    made.audio.push(audio);

    return audio;
  },
}));

const TRACKS = [
  { id: "one", title: "One", durationSeconds: 100, marks: [] },
  { id: "two", title: "Two", durationSeconds: 100, marks: [] },
];

beforeEach(() => {
  made.audio = [];
  pausing.mockClear();
  music.pause.mockClear();
  book.pause.mockClear();
});

describe("useTrackPreview", () => {
  it("plays the file a moment falls in, from there, pausing what else is playing", () => {
    const { result } = renderHook(() => useTrackPreview("book", TRACKS));

    act(() => {
      result.current.play("row", 130);
    });

    const [audio] = made.audio;

    audio?.dispatchEvent(new Event("loadedmetadata"));

    expect(result.current.playing).toBe("row");
    expect(audio?.getAttribute("src")).toBe("/api/books/book/chapters/two/audio");
    expect(audio?.currentTime).toBe(30);
    expect(music.pause).toHaveBeenCalled();
    expect(book.pause).not.toHaveBeenCalled();
  });

  it("stops when asked, and when whatever asked for it goes away", () => {
    const { result, unmount } = renderHook(() => useTrackPreview("book", TRACKS));

    act(() => {
      result.current.play("row", 0);
    });
    act(() => {
      result.current.stop();
    });
    expect(result.current.playing).toBeNull();

    act(() => {
      result.current.play("row", 0);
    });
    pausing.mockClear();
    unmount();
    expect(pausing).toHaveBeenCalledOnce();
  });
});
