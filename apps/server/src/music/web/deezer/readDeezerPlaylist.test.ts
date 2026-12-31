import { describe, expect, it, vi } from "vitest";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";
import { readDeezerPlaylist } from "@ValenceServer/music/web/deezer/readDeezerPlaylist";

const aWeb = (answer: JsonValue | null) => {
  const web = {
    json: vi.fn((): Promise<JsonValue | null> => Promise.resolve(answer)),
    bytes: vi.fn((): Promise<Uint8Array | null> => Promise.resolve(null)),
    text: vi.fn((): Promise<string | null> => Promise.resolve(null)),
  };

  return web satisfies MusicWeb;
};

describe("readDeezerPlaylist", () => {
  it("reads the name and songs of a playlist, with their lengths", async () => {
    const web = aWeb({
      title: "90s Rock",
      tracks: {
        data: [
          {
            title: "Everlong",
            artist: { name: "Foo Fighters" },
            album: { title: "The Colour" },
            duration: 250,
          },
          { title: "No artist" },
        ],
      },
    });

    await expect(
      readDeezerPlaylist(web, "https://www.deezer.com/en/playlist/1234"),
    ).resolves.toEqual({
      name: "90s Rock",
      songs: [{ title: "Everlong", artist: "Foo Fighters", album: "The Colour", seconds: 250 }],
      skipped: 1,
    });
    expect(web.json).toHaveBeenCalledWith("https://api.deezer.com/playlist/1234?limit=2000");
  });

  it("reads nothing from a link that is not a Deezer playlist", async () => {
    const web = aWeb(null);

    await expect(readDeezerPlaylist(web, "https://example.com/1")).resolves.toBeNull();
    expect(web.json).not.toHaveBeenCalled();
  });
});
