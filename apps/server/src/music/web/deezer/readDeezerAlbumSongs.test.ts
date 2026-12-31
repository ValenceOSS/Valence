import { describe, expect, it } from "vitest";
import { readDeezerAlbumSongs } from "@ValenceServer/music/web/deezer/readDeezerAlbumSongs";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const webOf = (answers: Readonly<Record<string, JsonValue>>): MusicWeb => ({
  json: (url) =>
    Promise.resolve(Object.entries(answers).find(([path]) => url.includes(path))?.[1] ?? null),
  bytes: () => Promise.resolve(null),
  text: () => Promise.resolve(null),
});

describe("readDeezerAlbumSongs", () => {
  it("reads the songs of the album Deezer finds by its artist and title", async () => {
    const web = webOf({
      "search/album": { data: [{ id: 7 }] },
      "album/7": {
        title: "Origin",
        cover_medium: "https://example.test/c.jpg",
        tracks: { data: [{ title: "Plug In Baby", artist: { name: "Muse" } }] },
      },
    });

    await expect(readDeezerAlbumSongs(web, "Muse", "Origin")).resolves.toEqual([
      {
        title: "Plug In Baby",
        artist: "Muse",
        album: "Origin",
        coverUrl: "https://example.test/c.jpg",
      },
    ]);
  });

  it("reads nothing where no album is found, or the album cannot be read", async () => {
    await expect(
      readDeezerAlbumSongs(webOf({ "search/album": { data: [] } }), "a", "b"),
    ).resolves.toEqual([]);
    await expect(
      readDeezerAlbumSongs(webOf({ "search/album": { data: [{ id: 7 }] } }), "a", "b"),
    ).resolves.toEqual([]);
  });
});
