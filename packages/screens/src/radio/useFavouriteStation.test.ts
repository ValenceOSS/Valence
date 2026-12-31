import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { favouriteStation } from "@ValenceClient/radio/fetchRadio";
import { radioQueries } from "@ValenceClient/query/radioQueries";
import { useFavouriteStation } from "@ValenceScreens/radio/useFavouriteStation";
import type { RadioStation } from "@ValenceContracts/schemas/RadioStation";
import type { ReactNode } from "react";

const toast = vi.hoisted(() => vi.fn());

vi.mock("@ValenceLabs/core/components/Toast/say", () => ({ say: toast }));
vi.mock("@ValenceClient/radio/fetchRadio", () => ({
  favouriteStation: vi.fn(),
  fetchMyRadio: vi.fn(),
  fetchRadioBrowse: vi.fn(),
  fetchRadioNowPlaying: vi.fn(),
  searchRadio: vi.fn(),
}));

const STATION: RadioStation = {
  key: "rb:1",
  name: "Jazz FM",
  streamUrl: "https://example.test/jazz",
  logoUrl: null,
  defaultLogoUrl: null,
  iconScope: null,
  country: null,
  tags: [],
  codec: null,
  bitrate: null,
  isFavourite: false,
  isOwn: false,
  playedAt: null,
};

const favouriting = () => {
  const cache = new QueryClient();
  const invalidate = vi.spyOn(cache, "invalidateQueries");
  const { result } = renderHook(() => useFavouriteStation(), {
    wrapper: ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: cache }, children),
  });

  return { favourite: result.current, invalidate };
};

describe("useFavouriteStation", () => {
  it("keeps a favourite and reads the stations again", async () => {
    vi.mocked(favouriteStation).mockResolvedValue(true);

    const { favourite, invalidate } = favouriting();

    favourite(STATION, true);

    await waitFor(() => {
      expect(invalidate).toHaveBeenCalledWith({ queryKey: radioQueries.key });
    });
    expect(favouriteStation).toHaveBeenCalledWith(STATION, true);
  });

  it("says so where it could not be kept", async () => {
    vi.mocked(favouriteStation).mockResolvedValue(false);

    const { favourite, invalidate } = favouriting();

    favourite(STATION, false);

    await waitFor(() => {
      expect(toast).toHaveBeenCalledWith("That couldn’t be saved. Try again.");
    });
    expect(invalidate).not.toHaveBeenCalled();
  });
});
