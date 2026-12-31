import { describe, expect, it } from "vitest";
import { aWebThatAnswers } from "@ValenceServer/testing/aWebThatAnswers";
import { readArtistTopSongs } from "@ValenceServer/music/web/readArtistTopSongs";

const ARTIST = { "search/artist": { data: [{ id: 7, name: "Bicep" }] } };

describe("readArtistTopSongs", () => {
  it("reads the artist’s most played songs on Deezer, each once, with its preview through this server", async () => {
    const web = aWebThatAnswers({
      ...ARTIST,
      "artist/7/top": {
        data: [
          {
            id: 11,
            title: "Glue (Radio Edit)",
            title_short: "Glue",
            duration: 268,
            preview: "https://cdnt-preview.dzcdn.net/a.mp3",
            album: {
              title: "Bicep",
              cover_xl: "https://cdn-images.dzcdn.net/glue.jpg",
              record_type: "album",
            },
          },
          {
            id: 12,
            title: "Apricots",
            title_short: "Apricots",
            duration: 300,
            preview: "",
            album: { title: "Apricots", cover_xl: null, record_type: "single" },
          },
          { id: 13, title: "glue", title_short: "glue", preview: "", album: null },
        ],
      },
    });

    expect(await readArtistTopSongs(web, "Bicep")).toEqual([
      {
        title: "Glue",
        album: "Bicep",
        albumType: null,
        seconds: 268,
        previewUrl: "/api/music/catalogue/deezer-previews/11",
        coverUrl: "https://cdn-images.dzcdn.net/glue.jpg",
      },
      {
        title: "Apricots",
        album: "Apricots",
        albumType: "single",
        seconds: 300,
        previewUrl: null,
        coverUrl: null,
      },
    ]);
  });

  it("keeps the fifty most played of the songs it asks Deezer for", async () => {
    const web = aWebThatAnswers({
      ...ARTIST,
      "artist/7/top": {
        data: Array.from({ length: 60 }, (_unused, at) => ({
          id: at + 1,
          title: `Song ${at.toString()}`,
          title_short: `Song ${at.toString()}`,
          preview: "",
          album: null,
        })),
      },
    });
    const songs = await readArtistTopSongs(web, "Bicep");

    expect(songs).toHaveLength(50);
    expect(songs.at(-1)?.title).toBe("Song 49");
  });

  it("reads nothing where Deezer does not know the artist", async () => {
    const web = aWebThatAnswers({ "search/artist": { data: [{ id: 7, name: "Somebody Else" }] } });

    expect(await readArtistTopSongs(web, "Bicep")).toEqual([]);
    expect(web.json).toHaveBeenCalledTimes(1);
  });
});
