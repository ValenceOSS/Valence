import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useLoadedImage } from "@ValenceScreens/music/useLoadedImage";

const made: { onload: (() => void) | null; src: string }[] = [];

class FakeImage {
  onload: (() => void) | null = null;
  src = "";

  constructor() {
    made.push(this);
  }
}

afterEach(() => {
  made.length = 0;
  vi.unstubAllGlobals();
});

describe("useLoadedImage", () => {
  it("gives nothing until the picture has loaded, then its address", () => {
    vi.stubGlobal("Image", FakeImage);

    const { result } = renderHook(() => useLoadedImage("/banner"));

    expect(result.current).toBeNull();

    act(() => {
      made[0]?.onload?.();
    });

    expect(result.current).toBe("/banner");
  });

  it("tries nothing where there is no picture", () => {
    vi.stubGlobal("Image", FakeImage);

    const { result } = renderHook(() => useLoadedImage(null));

    expect(result.current).toBeNull();
    expect(made).toHaveLength(0);
  });

  it("tries a picture the server is still finding only once the server says it has it", async () => {
    vi.stubGlobal("Image", FakeImage);
    const fetched = vi
      .fn<() => Promise<Response>>()
      .mockResolvedValueOnce(new Response(null, { status: 202 }))
      .mockResolvedValue(new Response(new Uint8Array([1]), { status: 200 }));

    vi.stubGlobal("fetch", fetched);
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      renderHook(() => useLoadedImage("/api/music/catalogue/artists/picture?name=A"));

      await act(async () => {
        await vi.advanceTimersByTimeAsync(100);
      });

      expect(made).toHaveLength(0);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(3000);
      });

      expect(made.map((one) => one.src)).toEqual(["/api/music/catalogue/artists/picture?name=A"]);
    } finally {
      vi.useRealTimers();
    }
  });
});
