import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useBrowserPlayer } from "@ValenceScreens/playback/useBrowserPlayer";

const asked = vi.hoisted(() => ({ readBrowserPlayer: vi.fn() }));

vi.mock("@ValenceScreens/playback/readBrowserPlayer", () => ({
  readBrowserPlayer: asked.readBrowserPlayer,
}));

describe("useBrowserPlayer", () => {
  it("is checking until the browser answers, then says what it found", async () => {
    asked.readBrowserPlayer.mockResolvedValue({ state: "ready" });

    const { result } = renderHook(() => useBrowserPlayer());

    expect(result.current).toEqual({ state: "checking" });

    await waitFor(() => {
      expect(result.current).toEqual({ state: "ready" });
    });
  });

  it("takes a check that fails as one that found nothing to play", async () => {
    asked.readBrowserPlayer.mockRejectedValue(new Error("lost"));

    const { result } = renderHook(() => useBrowserPlayer());

    await waitFor(() => {
      expect(result.current).toEqual({ state: "missing", gap: "codecs" });
    });
  });
});
