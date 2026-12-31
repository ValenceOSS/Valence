import { QueryClient } from "@tanstack/react-query";
import type { ArtistTopSongs } from "@ValenceContracts/schemas/ArtistTopSongs";
import { describe, expect, it, vi } from "vitest";
import type { PlaylistSummary } from "@ValenceContracts/schemas/Playlist";
import { musicQueries } from "@ValenceClient/query/musicQueries";

const music = vi.hoisted(() => ({
  fetchAlbum: vi.fn(),
  fetchAlbums: vi.fn(),
  fetchArtist: vi.fn(),
  fetchArtistStory: vi.fn(),
  fetchArtists: vi.fn(),
  fetchLiked: vi.fn(),
  fetchLyrics: vi.fn(),
  fetchTracks: vi.fn(),
  searchMusic: vi.fn(),
}));

const playlists = vi.hoisted(() => ({ fetchPlaylist: vi.fn(), fetchPlaylists: vi.fn() }));
const devices = vi.hoisted(() => ({ fetchMusicDevices: vi.fn() }));

vi.mock("@ValenceClient/music/fetchMusic", () => music);
vi.mock("@ValenceClient/music/fetchPlaylists", () => playlists);
vi.mock("@ValenceClient/music/musicDevices", () => devices);

const A_PLAYLIST: PlaylistSummary = {
  id: "p",
  name: "Top 25: Manchester",
  description: null,
  isShared: false,
  isOrdered: true,
  isMine: true,
  owner: null,
  entryCount: 0,
  lostCount: 0,
  missingCount: 0,
  durationSeconds: 0,
  artworkAlbumIds: [],
  hasOwnArtwork: false,
  catalogueUrl: null,
  isPreview: false,
  isSmart: false,
  rules: null,
  updatedAt: "2026-12-08T00:00:00.000Z",
};

describe("musicQueries", () => {
  it("writes a playlist it reads into the list of playlists, so its card matches its page", async () => {
    const cache = new QueryClient();
    const fresh = { ...A_PLAYLIST, hasOwnArtwork: true, missingCount: 25 };
    const other = { ...A_PLAYLIST, id: "q", name: "Other" };

    cache.setQueryData(musicQueries.playlists().queryKey, [A_PLAYLIST, other]);
    playlists.fetchPlaylist.mockResolvedValueOnce({ playlist: fresh, entries: [] });

    await cache.fetchQuery(musicQueries.playlist("p"));

    expect(cache.getQueryData(musicQueries.playlists().queryKey)).toEqual([fresh, other]);
  });

  it("keeps every music query under one key, so a scan can refresh them all", () => {
    const keys = [
      musicQueries.albums().queryKey,
      musicQueries.artists().queryKey,
      musicQueries.album("a").queryKey,
      musicQueries.artist("b").queryKey,
      musicQueries.liked().queryKey,
      musicQueries.lyrics("t").queryKey,
      musicQueries.playlists().queryKey,
      musicQueries.playlist("p").queryKey,
      musicQueries.devices().queryKey,
      musicQueries.artistStory("b").queryKey,
    ];

    for (const key of keys) {
      expect(key[0]).toBe("music");
    }
  });

  it("tells the followed artists apart from all of them", () => {
    expect(musicQueries.artists(true).queryKey).not.toEqual(musicQueries.artists(false).queryKey);
  });

  it("keeps each order of the artists apart, under the same key as the rest", () => {
    expect(musicQueries.artists(false, "recent").queryKey).toEqual([
      ...musicQueries.artists(false).queryKey,
      "recent",
    ]);
  });

  it("does not search for nothing", () => {
    expect(musicQueries.search("  ").enabled).toBe(false);
    expect(musicQueries.search("caramel").enabled).toBe(true);
  });

  it("keeps an artist's story apart from the artist, and for an hour", () => {
    expect(musicQueries.artistStory("b").queryKey).not.toEqual(musicQueries.artist("b").queryKey);
    expect(musicQueries.artistStory("b").staleTime).toBe(60 * 60 * 1000);
  });

  it("keeps an artist's top songs for an hour, but asks again where none came back", async () => {
    const cache = new QueryClient();
    const song = {
      title: "Glue",
      album: null,
      seconds: null,
      previewUrl: null,
      coverUrl: null,
      track: null,
    };
    const queryFn = vi
      .fn(() => Promise.resolve<ArtistTopSongs>({ songs: [song] }))
      .mockResolvedValueOnce({ songs: [] });
    const options = { ...musicQueries.topSongs("Bicep"), queryFn };

    await cache.fetchQuery(options);
    await cache.fetchQuery(options);
    await cache.fetchQuery(options);

    expect(queryFn).toHaveBeenCalledTimes(2);
  });
});
