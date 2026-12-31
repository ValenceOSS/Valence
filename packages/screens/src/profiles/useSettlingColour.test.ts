import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSettlingColour } from "@ValenceScreens/profiles/useSettlingColour";

const AMBER = "#e8a33a";

const GREEN = "#3ac47d";

const VIOLET = "#8b5ce8";

const keep = vi.fn<(colour: string) => void>();

beforeEach(() => {
  keep.mockReset();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useSettlingColour", () => {
  it("has no colour moving before one is chosen", () => {
    const { result } = renderHook(() => useSettlingColour(keep));

    expect(result.current.moving).toBeNull();
  });

  it("shows the colour chosen while it settles, and keeps nothing yet", () => {
    const { result } = renderHook(() => useSettlingColour(keep));

    act(() => {
      result.current.choose(GREEN);
    });

    expect(result.current.moving).toBe(GREEN);
    expect(keep).not.toHaveBeenCalled();
  });

  it("keeps the colour once half a second has passed without another", () => {
    const { result } = renderHook(() => useSettlingColour(keep));

    act(() => {
      result.current.choose(GREEN);
    });

    act(() => {
      vi.advanceTimersByTime(499);
    });

    expect(keep).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });

    expect(keep).toHaveBeenCalledTimes(1);
    expect(keep).toHaveBeenCalledWith(GREEN);
  });

  it("lets go of the colour moving once it is kept", () => {
    const { result } = renderHook(() => useSettlingColour(keep));

    act(() => {
      result.current.choose(GREEN);
    });

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(result.current.moving).toBeNull();
  });

  it("keeps only the last of several chosen quickly, waiting from the last", () => {
    const { result } = renderHook(() => useSettlingColour(keep));

    act(() => {
      result.current.choose(AMBER);
    });

    act(() => {
      vi.advanceTimersByTime(300);
    });

    act(() => {
      result.current.choose(GREEN);
    });

    act(() => {
      vi.advanceTimersByTime(300);
    });

    act(() => {
      result.current.choose(VIOLET);
    });

    expect(result.current.moving).toBe(VIOLET);

    act(() => {
      vi.advanceTimersByTime(499);
    });

    expect(keep).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });

    expect(keep).toHaveBeenCalledTimes(1);
    expect(keep).toHaveBeenCalledWith(VIOLET);
  });

  it("keeps a colour still settling when whatever chose it goes away", () => {
    const { result, unmount } = renderHook(() => useSettlingColour(keep));

    act(() => {
      result.current.choose(GREEN);
    });

    unmount();

    expect(keep).toHaveBeenCalledTimes(1);
    expect(keep).toHaveBeenCalledWith(GREEN);

    vi.advanceTimersByTime(500);

    expect(keep).toHaveBeenCalledTimes(1);
  });

  it("does not keep a settled colour again when whatever chose it goes away", () => {
    const { result, unmount } = renderHook(() => useSettlingColour(keep));

    act(() => {
      result.current.choose(GREEN);
    });

    act(() => {
      vi.advanceTimersByTime(500);
    });

    unmount();

    expect(keep).toHaveBeenCalledTimes(1);
  });

  it("keeps nothing when whatever was choosing goes away having chosen nothing", () => {
    const { unmount } = renderHook(() => useSettlingColour(keep));

    unmount();

    expect(keep).not.toHaveBeenCalled();
  });

  it("keeps a colour left settling on going away with the keeper it was given last", () => {
    const later = vi.fn<(colour: string) => void>();
    const { result, rerender, unmount } = renderHook(
      ({ keeper }: { keeper: (colour: string) => void }) => useSettlingColour(keeper),
      { initialProps: { keeper: keep } },
    );

    act(() => {
      result.current.choose(GREEN);
    });

    rerender({ keeper: later });
    unmount();

    expect(later).toHaveBeenCalledWith(GREEN);
    expect(keep).not.toHaveBeenCalled();
  });

  it("keeps a colour once it settles with the keeper it was given last", () => {
    const later = vi.fn<(colour: string) => void>();
    const { result, rerender } = renderHook(
      ({ keeper }: { keeper: (colour: string) => void }) => useSettlingColour(keeper),
      { initialProps: { keeper: keep } },
    );

    act(() => {
      result.current.choose(GREEN);
    });

    rerender({ keeper: later });

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(later).toHaveBeenCalledWith(GREEN);
    expect(keep).not.toHaveBeenCalled();
  });
});
