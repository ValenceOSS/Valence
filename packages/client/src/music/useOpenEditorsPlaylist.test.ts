import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHookInACache } from "@ValenceClient/testing/renderHookInACache";
import { useOpenEditorsPlaylist } from "@ValenceClient/music/useOpenEditorsPlaylist";

const PLAYLIST = {
  id: "apple:pl.1",
  url: "https://music.apple.com/gb/playlist/x/pl.1",
  title: "Christmas Hits",
  curator: "Apple Music Holiday",
  coverUrl: null,
  source: "apple" as const,
  leadArtist: null,
  chart: null,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useOpenEditorsPlaylist", () => {
  it("imports the playlist kept in step, and gives the copy’s id", async () => {
    const fetchMock = vi.fn((_path: string, _init?: RequestInit) =>
      Promise.resolve(
        Response.json({
          playlistId: "p1",
          name: "Christmas Hits",
          songs: 50,
          matched: 40,
          skipped: 0,
        }),
      ),
    );

    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHookInACache(() => useOpenEditorsPlaylist());

    await expect(result.current(PLAYLIST)).resolves.toBe("p1");

    const [path, init] = fetchMock.mock.calls[0] ?? [];

    expect(path).toBe("/api/music/playlists/import");
    expect(JSON.parse(typeof init?.body === "string" ? init.body : "{}")).toEqual({
      name: "Christmas Hits",
      source: { kind: "apple", url: PLAYLIST.url },
      keepsSynced: true,
      isPreview: true,
    });
  });

  it("gives nothing where the server refused", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(Response.json({ error: "x", code: "x", values: {} }, { status: 422 })),
      ),
    );

    const { result } = renderHookInACache(() => useOpenEditorsPlaylist());

    await expect(result.current(PLAYLIST)).resolves.toBeNull();
  });
});
