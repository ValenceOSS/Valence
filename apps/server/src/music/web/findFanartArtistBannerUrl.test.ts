import { describe, expect, it, vi } from "vitest";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import { findFanartArtistBannerUrl } from "@ValenceServer/music/web/findFanartArtistBannerUrl";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const aWeb = (answer: JsonValue) => {
  const web = {
    json: vi.fn((): Promise<JsonValue | null> => Promise.resolve(answer)),
    bytes: vi.fn((): Promise<Uint8Array | null> => Promise.resolve(null)),
    text: vi.fn((): Promise<string | null> => Promise.resolve(null)),
  };

  return web satisfies MusicWeb;
};

describe("findFanartArtistBannerUrl", () => {
  it("takes the most liked background", async () => {
    const web = aWeb({
      artistbackground: [
        { url: "https://assets.fanart.tv/a.jpg", likes: "1" },
        { url: "https://assets.fanart.tv/b.jpg", likes: "7" },
      ],
    });

    await expect(findFanartArtistBannerUrl(web, "a-key", "mbid-1")).resolves.toBe(
      "https://assets.fanart.tv/b.jpg",
    );
    expect(web.json).toHaveBeenCalledWith(
      "https://webservice.fanart.tv/v3/music/mbid-1?api_key=a-key",
    );
  });

  it("asks nothing without a key or an identifier", async () => {
    const web = aWeb({});

    await expect(findFanartArtistBannerUrl(web, "", "mbid-1")).resolves.toBeNull();
    await expect(findFanartArtistBannerUrl(web, "a-key", null)).resolves.toBeNull();
    expect(web.json).not.toHaveBeenCalled();
  });

  it("gives nothing where fanart.tv has no background", async () => {
    await expect(findFanartArtistBannerUrl(aWeb({}), "a-key", "mbid-1")).resolves.toBeNull();
  });
});
