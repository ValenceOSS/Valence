import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { answerMusicRequests } from "@ValenceScreens/testing/answerMusicRequests";
import { useEditorsPlaylistOf } from "@ValenceScreens/music/useEditorsPlaylistOf";

const PLAYLIST = {
  id: "apple:pl.1",
  url: "https://music.apple.com/gb/playlist/x/pl.1",
  title: "Top 100: UK",
  curator: null,
  coverUrl: null,
  leadArtist: null,
  chart: null,
  source: "apple",
};

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);

describe("useEditorsPlaylistOf", () => {
  it("finds the editors playlist a playlist follows", async () => {
    vi.stubGlobal(
      "fetch",
      answerMusicRequests({
        "/api/music/editors": { shelves: [{ title: null, playlists: [PLAYLIST] }] },
      }),
    );

    const { result } = renderHook(() => useEditorsPlaylistOf(PLAYLIST.url), { wrapper });

    await waitFor(() => {
      expect(result.current?.id).toBe("apple:pl.1");
    });
  });
});
