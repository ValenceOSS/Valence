import { describe, expect, it } from "vitest";
import { readDeezerTopSongs } from "@ValenceServer/music/web/deezer/readDeezerTopSongs";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const webOf = (answers: Readonly<Record<string, JsonValue>>): MusicWeb => ({
  json: (url) =>
    Promise.resolve(Object.entries(answers).find(([path]) => url.includes(path))?.[1] ?? null),
  bytes: () => Promise.resolve(null),
  text: () => Promise.resolve(null),
});

describe("readDeezerTopSongs", () => {
  it("reads an artist’s most played songs on Deezer", async () => {
    const web = webOf({
      "artist/5/top?limit=2": {
        data: [
          {
            title: "Hit",
            artist: { name: "Artist" },
            album: { title: "Album", cover_medium: "c" },
          },
          null,
        ],
      },
    });

    await expect(readDeezerTopSongs(web, 5, 2)).resolves.toEqual([
      { title: "Hit", artist: "Artist", album: "Album", coverUrl: "c" },
    ]);
    await expect(readDeezerTopSongs(webOf({}), 5, 2)).resolves.toEqual([]);
  });
});
