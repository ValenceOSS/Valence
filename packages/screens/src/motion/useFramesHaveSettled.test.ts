import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useFramesHaveSettled } from "@ValenceScreens/motion/useFramesHaveSettled";

let next: FrameRequestCallback | null = null;

/**
 * Draws one frame at a moment.
 *
 * @param at - When it is drawn, in milliseconds.
 */
const drawAt = (at: number) => {
  act(() => {
    const drawn = next;

    next = null;
    drawn?.(at);
  });
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    next = callback;

    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    next = null;
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useFramesHaveSettled", () => {
  it("waits through a busy frame, then for three quick ones in a row", () => {
    const { result } = renderHook(() => useFramesHaveSettled(true));

    [0, 8, 16, 96, 104, 112].forEach(drawAt);
    expect(result.current).toBe(false);

    drawAt(120);
    expect(result.current).toBe(true);
  });

  it("counts a 60Hz screen as quick", () => {
    const { result } = renderHook(() => useFramesHaveSettled(true));

    [0, 17, 34, 51].forEach(drawAt);

    expect(result.current).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("does not wait for ever on a device that never draws quickly", () => {
    const { result } = renderHook(() => useFramesHaveSettled(true));

    [0, 100, 200, 300].forEach(drawAt);
    expect(result.current).toBe(false);

    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(result.current).toBe(true);
    expect(next).toBeNull();
  });

  it("starts again where what arrived is taken back", () => {
    const { result, rerender } = renderHook(({ has }) => useFramesHaveSettled(has), {
      initialProps: { has: true },
    });

    [0, 8, 16, 24].forEach(drawAt);
    expect(result.current).toBe(true);

    rerender({ has: false });
    expect(result.current).toBe(false);

    rerender({ has: true });
    expect(result.current).toBe(false);
  });
});
