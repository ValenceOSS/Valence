import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { musicQueries } from "@ValenceClient/query/musicQueries";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { useRereadAfterSongRequest } from "@ValenceClient/requests/useRereadAfterSongRequest";
import type { ReactNode } from "react";

describe("useRereadAfterSongRequest", () => {
  it("reads the requests, playlists, mixes and top songs again, so a missing song shows it was asked for", () => {
    const cache = new QueryClient();
    const invalidate = vi.spyOn(cache, "invalidateQueries");
    const { result } = renderHook(() => useRereadAfterSongRequest(), {
      wrapper: ({ children }: { children: ReactNode }) =>
        createElement(QueryClientProvider, { client: cache }, children),
    });

    expect(invalidate).not.toHaveBeenCalled();

    result.current();

    expect(invalidate).toHaveBeenCalledWith({ queryKey: requestsQueries.key });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: musicQueries.playlistsKey });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: musicQueries.mixesKey });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: musicQueries.topSongsKey });
  });
});
