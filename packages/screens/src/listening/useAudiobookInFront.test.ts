import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { tracksOf } from "@ValenceClient/books/tracksOf";
import { aFakeAudiobookPlayer } from "@ValenceClient/testing/aFakeAudiobookPlayer";
import { aFakeMusicPlayer } from "@ValenceClient/testing/aFakeMusicPlayer";
import { anAudiobook } from "@ValenceClient/testing/anAudiobook";
import { aTrack } from "@ValenceClient/testing/aTrack";
import { useAudiobookInFront } from "@ValenceScreens/listening/useAudiobookInFront";

const theMusicPlayer = vi.hoisted(() => vi.fn());

vi.mock("@ValenceClient/music/theMusicPlayer", () => ({ theMusicPlayer }));

describe("useAudiobookInFront", () => {
  it("puts the audiobook in front once it plays, and the music once that plays after it", () => {
    const book = aFakeAudiobookPlayer();
    const playing = aFakeMusicPlayer();
    const { book: which, chapters } = anAudiobook();

    theMusicPlayer.mockReturnValue(playing.player);

    const { result } = renderHook(() => useAudiobookInFront(book.player));

    expect(result.current).toBe(false);

    act(() => {
      book.player.open(which, tracksOf(chapters), null);
      book.audio.fire("playing");
    });

    expect(result.current).toBe(true);

    act(() => {
      playing.set({ current: aTrack(1), isPlaying: true });
    });

    expect(result.current).toBe(false);
  });
});
