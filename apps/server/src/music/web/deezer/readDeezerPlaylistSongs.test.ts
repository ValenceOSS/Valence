import { describe, expect, it } from "vitest";
import { readDeezerPlaylistSongs } from "@ValenceServer/music/web/deezer/readDeezerPlaylistSongs";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const webOf = (answers: Readonly<Record<string, JsonValue>>): MusicWeb => ({
  json: (url) =>
    Promise.resolve(Object.entries(answers).find(([path]) => url.includes(path))?.[1] ?? null),
  bytes: () => Promise.resolve(null),
  text: () => Promise.resolve(null),
});

const TRACK = {
  title: "Song",
  artist: { name: "Artist" },
  album: { title: "Album", cover_medium: null },
};

describe("readDeezerPlaylistSongs", () => {
  it("reads a long playlist, the one Deezer’s editors made where there is one", async () => {
    const web = webOf({
      "search/playlist": {
        data: [
          null,
          { id: 1, nb_tracks: 5, user: { name: "Deezer Rock Editor" } },
          { id: 2, nb_tracks: 50, user: { name: "someone" } },
          { id: 3, nb_tracks: 60, user: { name: "Deezer Rock Editor" } },
        ],
      },
      "playlist/3/tracks?limit=10": { data: [TRACK, null] },
    });

    await expect(readDeezerPlaylistSongs(web, "rock", 10)).resolves.toEqual([
      { title: "Song", artist: "Artist", album: "Album", coverUrl: null },
    ]);
  });

  it("takes the first long playlist where no editor made one", async () => {
    const web = webOf({
      "search/playlist": { data: [{ id: 2, nb_tracks: 50, user: null }] },
      "playlist/2/tracks": { data: [{ ...TRACK, album: null }] },
    });

    await expect(readDeezerPlaylistSongs(web, "rock", 10)).resolves.toEqual([
      { title: "Song", artist: "Artist", album: null, coverUrl: null },
    ]);
  });

  it("reads nothing where no playlist is long enough or its songs cannot be read", async () => {
    await expect(
      readDeezerPlaylistSongs(
        webOf({ "search/playlist": { data: [{ id: 1, nb_tracks: 3, user: null }] } }),
        "x",
        10,
      ),
    ).resolves.toEqual([]);
    await expect(
      readDeezerPlaylistSongs(
        webOf({ "search/playlist": { data: [{ id: 2, nb_tracks: 50, user: null }] } }),
        "x",
        10,
      ),
    ).resolves.toEqual([]);
    await expect(readDeezerPlaylistSongs(webOf({}), "x", 10)).resolves.toEqual([]);
  });
});
