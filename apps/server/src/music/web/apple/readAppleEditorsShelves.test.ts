import { describe, expect, it, vi } from "vitest";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";
import { readAppleEditorsShelves } from "@ValenceServer/music/web/apple/readAppleEditorsShelves";

const playlist = (n: number): JsonValue => ({
  titleLinks: [{ title: `List ${n.toString()}` }],
  subtitleLinks: [{ title: n === 2 ? "Apple Music Holiday" : "Festive Friends" }],
  artwork: { dictionary: { url: "https://is1.mzstatic.com/a/{w}x{h}bb.{f}" } },
  contentDescriptor: {
    kind: "playlist",
    identifiers: { storeAdamID: `pl.${n.toString()}` },
    url: `https://music.apple.com/gb/playlist/x/pl.${n.toString()}`,
  },
});

const aWeb = (sections: JsonValue) => {
  const web = {
    json: vi.fn((): Promise<JsonValue | null> => Promise.resolve(null)),
    bytes: vi.fn((): Promise<Uint8Array | null> => Promise.resolve(null)),
    text: vi.fn((): Promise<string | null> =>
      Promise.resolve(
        `<script type="application/json" id="serialized-server-data">${JSON.stringify({
          data: [{ data: { sections } }],
        })}</script>`,
      ),
    ),
  };

  return web satisfies MusicWeb;
};

describe("readAppleEditorsShelves", () => {
  it("reads each row of playlists under its heading", async () => {
    const web = aWeb([
      {
        itemKind: "squareLockup",
        header: { item: { titleLink: { title: "Christmas is Coming" } } },
        items: [playlist(1), playlist(2), playlist(3), playlist(4), { titleLinks: [] }],
      },
    ]);

    const [shelf] = await readAppleEditorsShelves(web, "GB");

    expect(web.text).toHaveBeenCalledWith("https://music.apple.com/gb/browse");
    expect(shelf?.title).toBe("Christmas is Coming");
    expect(shelf?.playlists).toHaveLength(4);
    expect(shelf?.playlists[1]?.curator).toBeNull();
    expect(shelf?.playlists[0]).toEqual({
      id: "apple:pl.1",
      url: "https://music.apple.com/gb/playlist/x/pl.1",
      title: "List 1",
      curator: "Festive Friends",
      coverUrl: "https://is1.mzstatic.com/a/600x600bb.jpg",
      source: "apple",
      leadArtist: null,
      chart: null,
    });
  });

  it("leaves out a row with too few playlists, or with no heading", async () => {
    const web = aWeb([
      {
        itemKind: "squareLockup",
        header: { item: { titleLink: { title: "Few" } } },
        items: [playlist(1)],
      },
      { itemKind: "squareLockup", items: [playlist(1), playlist(2), playlist(3), playlist(4)] },
    ]);

    await expect(readAppleEditorsShelves(web, "gb")).resolves.toEqual([]);
  });
});
