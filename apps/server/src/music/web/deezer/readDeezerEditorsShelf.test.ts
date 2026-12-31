import { describe, expect, it, vi } from "vitest";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";
import { readDeezerEditorsShelf } from "@ValenceServer/music/web/deezer/readDeezerEditorsShelf";

const aWeb = (answer: JsonValue | null) => {
  const web = {
    json: vi.fn((): Promise<JsonValue | null> => Promise.resolve(answer)),
    bytes: vi.fn((): Promise<Uint8Array | null> => Promise.resolve(null)),
    text: vi.fn((): Promise<string | null> => Promise.resolve(null)),
  };

  return web satisfies MusicWeb;
};

describe("readDeezerEditorsShelf", () => {
  it("reads the chart’s playlists as one row", async () => {
    const web = aWeb({
      data: [
        {
          id: 1,
          title: "90s Rock",
          link: "https://www.deezer.com/playlist/1",
          picture_xl: "https://cdn/x.jpg",
          user: { name: "Deezer Rock Editor" },
        },
      ],
    });

    await expect(readDeezerEditorsShelf(web, 20)).resolves.toEqual({
      title: null,
      playlists: [
        {
          id: "deezer:1",
          url: "https://www.deezer.com/playlist/1",
          title: "90s Rock",
          curator: "Deezer Rock Editor",
          coverUrl: "https://cdn/x.jpg",
          source: "deezer",
          leadArtist: null,
          chart: null,
        },
      ],
    });
    expect(web.json).toHaveBeenCalledWith("https://api.deezer.com/chart/0/playlists?limit=20");
  });

  it("gives nothing where Deezer gave no playlists", async () => {
    await expect(readDeezerEditorsShelf(aWeb(null), 20)).resolves.toBeNull();
  });
});
