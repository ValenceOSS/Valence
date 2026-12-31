import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { forgetTheMusicPlayer } from "@ValenceClient/music/theMusicPlayer";
import { forgetThePreviewPlayer } from "@ValenceClient/music/thePreviewPlayer";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { usePreview } from "@ValenceClient/music/usePreview";
import type { PreviewAudio } from "@ValenceClient/music/PreviewAudio";

afterEach(() => {
  forgetThePreviewPlayer();
  forgetTheMusicPlayer();
});

const anAudio = (): PreviewAudio => ({
  src: "",
  currentTime: 0,
  duration: Number.NaN,
  paused: true,
  play: () => Promise.resolve(),
  pause: () => {},
  addEventListener: () => {},
});

describe("usePreview", () => {
  it("says whether a song’s preview is the one playing, and starts and stops it", () => {
    installPlatform(aFakePlatform({ previewAudio: anAudio }));

    const { result } = renderHook(() => ({
      a: usePreview("/preview/a"),
      b: usePreview("/preview/b"),
    }));

    expect(result.current.a).toMatchObject({ isAvailable: true, isPlaying: false, progress: 0 });

    act(() => {
      result.current.a.toggle();
    });

    expect(result.current.a.isPlaying).toBe(true);
    expect(result.current.b.isPlaying).toBe(false);

    act(() => {
      result.current.a.toggle();
    });

    expect(result.current.a.isPlaying).toBe(false);
  });

  it("offers nothing for a song with no preview, or on a host that cannot play one", () => {
    installPlatform(aFakePlatform());

    const { result } = renderHook(() => usePreview("/preview/a"));

    expect(result.current.isAvailable).toBe(false);

    forgetThePreviewPlayer();
    installPlatform(aFakePlatform({ previewAudio: anAudio }));

    expect(renderHook(() => usePreview(null)).result.current.isAvailable).toBe(false);
  });

  it("offers a preview found by the song’s name only once the server has found it", async () => {
    forgetThePreviewPlayer();
    installPlatform(aFakePlatform({ previewAudio: anAudio }));

    const fetchMock = vi
      .fn(() => Promise.resolve(new Response(null, { status: 204 })))
      .mockResolvedValueOnce(new Response(null, { status: 202 }));

    vi.stubGlobal("fetch", fetchMock);

    vi.useFakeTimers({ shouldAdvanceTime: true });
    onTestFinished(() => {
      vi.useRealTimers();
    });

    const named = "/api/music/catalogue/named-previews?title=Glue&artist=Bicep";
    const { result } = renderHook(() => usePreview(named));

    expect(result.current.isAvailable).toBe(false);
    await act(() => vi.advanceTimersByTimeAsync(2_500));
    await waitFor(
      () => {
        expect(result.current.isAvailable).toBe(true);
      },
      { timeout: 5000 },
    );
    expect(fetchMock).toHaveBeenCalledWith(named, expect.objectContaining({ method: "HEAD" }));

    vi.unstubAllGlobals();
  });
});
