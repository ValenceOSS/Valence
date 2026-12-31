import { afterEach, describe, expect, it, vi } from "vitest";
import { followPlaylist } from "@ValenceClient/music/followPlaylist";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("followPlaylist", () => {
  it("asks the server to follow the playlist, and says whether it did", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));

    vi.stubGlobal("fetch", fetchMock);

    await expect(followPlaylist("p1")).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/music/playlists/p1/follow",
      expect.objectContaining({ method: "PUT" }),
    );

    fetchMock.mockResolvedValueOnce(new Response('{"error":"x","code":"y"}', { status: 404 }));

    await expect(followPlaylist("p1")).resolves.toBe(false);
  });
});
