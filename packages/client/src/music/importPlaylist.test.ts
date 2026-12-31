import { afterEach, describe, expect, it, vi } from "vitest";
import { aServerAnswering } from "@ValenceClient/testing/aServerAnswering";
import { importPlaylist, listListenBrainzPlaylists } from "@ValenceClient/music/importPlaylist";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("importPlaylist", () => {
  it("sends a playlist to import and reads what was made", async () => {
    const made = {
      playlistId: "6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0b0b",
      name: "Imported",
      songs: 2,
      matched: 1,
      skipped: 0,
    };
    const fetchMock = aServerAnswering(made);
    const asked = {
      source: { kind: "spotify", url: "https://open.spotify.com/playlist/x" },
    } as const;

    await expect(importPlaylist(asked)).resolves.toEqual({ kind: "answered", value: made });
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/music/playlists/import");
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
      method: "POST",
      body: JSON.stringify(asked),
    });
  });
});

describe("listListenBrainzPlaylists", () => {
  it("lists a ListenBrainz user’s playlists", async () => {
    const fetchMock = aServerAnswering({ playlists: [] });

    await expect(listListenBrainzPlaylists("some one")).resolves.toEqual({
      kind: "answered",
      value: { playlists: [] },
    });
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "/api/music/playlists/import/listenbrainz?user=some+one",
    );
  });
});
