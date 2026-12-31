import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { aFakeMusicPlayerWith } from "@ValenceClient/testing/aFakeMusicPlayerWith";
import { notePlayedStation } from "@ValenceClient/radio/fetchRadio";
import { radioQueries } from "@ValenceClient/query/radioQueries";
import { usePlayStation } from "@ValenceClient/radio/usePlayStation";
import type { RadioStation } from "@ValenceContracts/schemas/RadioStation";
import type { ReactNode } from "react";

const theMusicPlayer = vi.hoisted(() => vi.fn());

vi.mock("@ValenceClient/music/theMusicPlayer", () => ({ theMusicPlayer }));
vi.mock("@ValenceClient/radio/fetchRadio", () => ({
  fetchMyRadio: vi.fn(),
  fetchRadioBrowse: vi.fn(),
  fetchRadioNowPlaying: vi.fn(),
  notePlayedStation: vi.fn(),
  searchRadio: vi.fn(),
}));

const STATION: RadioStation = {
  key: "rb:1",
  name: "Jazz FM",
  streamUrl: "https://example.test/jazz",
  logoUrl: "https://example.test/logo.png",
  defaultLogoUrl: null,
  iconScope: null,
  country: null,
  tags: [],
  codec: "MP3",
  bitrate: 128,
  isFavourite: false,
  isOwn: false,
  playedAt: null,
};

describe("usePlayStation", () => {
  it("plays a station live and notes it among those played lately", async () => {
    const { player } = aFakeMusicPlayerWith(() => vi.fn());
    const cache = new QueryClient();
    const invalidate = vi.spyOn(cache, "invalidateQueries");

    theMusicPlayer.mockReturnValue(player);
    vi.mocked(notePlayedStation).mockResolvedValue();

    const { result } = renderHook(() => usePlayStation(), {
      wrapper: ({ children }: { children: ReactNode }) =>
        createElement(QueryClientProvider, { client: cache }, children),
    });

    result.current(STATION);

    expect(player.playStation).toHaveBeenCalledWith({
      key: "rb:1",
      name: "Jazz FM",
      logoUrl: "https://example.test/logo.png",
      streamUrl: "https://example.test/jazz",
      codec: "MP3",
      bitrate: 128,
    });
    expect(notePlayedStation).toHaveBeenCalledWith(STATION);
    await waitFor(() => {
      expect(invalidate).toHaveBeenCalledWith({ queryKey: radioQueries.mine().queryKey });
    });
  });
});
