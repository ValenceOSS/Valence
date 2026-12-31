import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useLoadsMoreNearTheEnd } from "@ValenceScreens/scrolling/useLoadsMoreNearTheEnd";

type Seen = (entries: { isIntersecting: boolean }[]) => void;

const watched = vi.hoisted((): { seen: Seen | null; disconnect: () => void } => ({
  seen: null,
  disconnect: vi.fn(),
}));

class FakeObserver {
  constructor(seen: Seen) {
    watched.seen = seen;
  }

  observe = vi.fn();

  disconnect = watched.disconnect;
}

afterEach(() => {
  vi.unstubAllGlobals();
  watched.seen = null;
});

describe("useLoadsMoreNearTheEnd", () => {
  it("loads more as the end of the list comes near, and stops watching when there is no more", () => {
    vi.stubGlobal("IntersectionObserver", FakeObserver);

    const loadMore = vi.fn();
    const { result, rerender } = renderHook(
      ({ hasMore }: { hasMore: boolean }) => useLoadsMoreNearTheEnd(hasMore, false, loadMore),
      { initialProps: { hasMore: true } },
    );

    act(() => {
      result.current(document.createElement("div"));
    });

    watched.seen?.([{ isIntersecting: false }]);
    expect(loadMore).not.toHaveBeenCalled();

    watched.seen?.([{ isIntersecting: true }]);
    expect(loadMore).toHaveBeenCalledOnce();

    rerender({ hasMore: false });
    expect(watched.disconnect).toHaveBeenCalled();
  });

  it("watches nothing until there is an end to watch", () => {
    vi.stubGlobal("IntersectionObserver", FakeObserver);

    renderHook(() => useLoadsMoreNearTheEnd(true, false, vi.fn()));

    expect(watched.seen).toBeNull();
  });
});
