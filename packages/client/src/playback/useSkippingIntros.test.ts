import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  INTRO_SKIPPED_SHOWS_MS,
  useSkippingIntros,
} from "@ValenceClient/playback/useSkippingIntros";
import type { MediaSegment } from "@ValenceContracts/schemas/MediaSegment";

const INTRO: MediaSegment = { kind: "intro", startSeconds: 0, endSeconds: 50, source: "manual" };

const SEGMENTS = [INTRO];

type Held = {
  mediaId: string;
  opensAt: number;
  segments: readonly MediaSegment[];
  positionSeconds: number;
  isPlaying: boolean;
  isOn: boolean;
  party: { isHost: boolean } | undefined;
};

/**
 * Holds the hook as a player would, starting from what is given.
 *
 * @param change - What differs from a profile skipping intros, alone, at the start of an episode.
 * @returns The hook, and what it told the player to move to.
 */
const holding = (change: Partial<Held> = {}) => {
  const onMoveTo = vi.fn<(seconds: number) => void>();
  const hook = renderHook((props: Held) => useSkippingIntros({ ...props, onMoveTo }), {
    initialProps: {
      mediaId: "episode-1",
      opensAt: 0,
      segments: SEGMENTS,
      positionSeconds: 0,
      isPlaying: true,
      isOn: true,
      party: undefined,
      ...change,
    },
  });

  return { ...hook, onMoveTo };
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useSkippingIntros", () => {
  it("skips an intro playback starts in, once, and says so", () => {
    const { result, rerender, onMoveTo } = holding();

    expect(onMoveTo).toHaveBeenCalledOnce();
    expect(onMoveTo).toHaveBeenCalledWith(50);
    expect(result.current.skipped).toEqual(INTRO);

    rerender({
      mediaId: "episode-1",
      opensAt: 0,
      segments: SEGMENTS,
      positionSeconds: 0.25,
      isPlaying: true,
      isOn: true,
      party: undefined,
    });

    expect(onMoveTo).toHaveBeenCalledOnce();
  });

  it("stops saying so after a while", () => {
    const { result } = holding();

    act(() => {
      vi.advanceTimersByTime(INTRO_SKIPPED_SHOWS_MS);
    });

    expect(result.current.skipped).toBeNull();
  });

  it("goes back to the start of the intro when asked, and leaves it playing", () => {
    const { result, rerender, onMoveTo } = holding();

    act(() => {
      result.current.onWatchIt();
    });

    expect(onMoveTo).toHaveBeenLastCalledWith(0);
    expect(result.current.skipped).toBeNull();

    for (const positionSeconds of [50, 0, 0.5, 1]) {
      rerender({
        mediaId: "episode-1",
        opensAt: 0,
        segments: SEGMENTS,
        positionSeconds,
        isPlaying: true,
        isOn: true,
        party: undefined,
      });
    }

    expect(onMoveTo).toHaveBeenCalledTimes(2);
  });

  it("stops saying so when told to", () => {
    const { result } = holding();

    act(() => {
      result.current.onForget();
    });

    expect(result.current.skipped).toBeNull();
  });

  it("skips nothing where the profile did not choose it", () => {
    const { result, onMoveTo } = holding({ isOn: false });

    expect(onMoveTo).not.toHaveBeenCalled();
    expect(result.current.skipped).toBeNull();
  });

  it("skips nothing while nothing is playing", () => {
    const { onMoveTo } = holding({ isPlaying: false });

    expect(onMoveTo).not.toHaveBeenCalled();
  });

  it("skips nothing for somebody in a watch party they are not hosting", () => {
    const { onMoveTo } = holding({ party: { isHost: false } });

    expect(onMoveTo).not.toHaveBeenCalled();
  });

  it("skips for the host of a watch party, through the room", () => {
    const { onMoveTo } = holding({ party: { isHost: true } });

    expect(onMoveTo).toHaveBeenCalledWith(50);
  });

  it("skips an intro whose choice arrived a moment after playback began", () => {
    const { rerender, onMoveTo } = holding({ isOn: false });

    rerender({
      mediaId: "episode-1",
      opensAt: 0,
      segments: SEGMENTS,
      positionSeconds: 1,
      isPlaying: true,
      isOn: true,
      party: undefined,
    });

    expect(onMoveTo).toHaveBeenCalledWith(50);
  });

  it("starts again for the next episode, and skips its intro too", () => {
    const { result, rerender, onMoveTo } = holding();

    rerender({
      mediaId: "episode-2",
      opensAt: 0,
      segments: SEGMENTS,
      positionSeconds: 2580,
      isPlaying: true,
      isOn: true,
      party: undefined,
    });

    expect(result.current.skipped).toBeNull();

    rerender({
      mediaId: "episode-2",
      opensAt: 0,
      segments: SEGMENTS,
      positionSeconds: 0,
      isPlaying: true,
      isOn: true,
      party: undefined,
    });

    expect(onMoveTo).toHaveBeenCalledTimes(2);
    expect(result.current.skipped).toEqual(INTRO);
  });
});
