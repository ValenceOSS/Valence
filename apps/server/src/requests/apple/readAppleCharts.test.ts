import { describe, expect, it } from "vitest";
import { artistPictureUrl } from "@ValenceServer/requests/musicBrainz/artistPictureUrl";
import { readAppleCharts } from "@ValenceServer/requests/apple/readAppleCharts";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const webOf = (answer: (url: string) => JsonValue | null): MusicWeb => ({
  json: (url) => Promise.resolve(answer(url)),
  bytes: () => Promise.resolve(null),
  text: () => Promise.resolve(null),
});

const aResult = (id: string, name: string, artistName: string, artistUrl?: string) => ({
  id,
  name,
  artistName,
  ...(artistUrl === undefined ? {} : { artistUrl }),
  artworkUrl100: "https://example.test/art/100x100bb.jpg",
});

describe("readAppleCharts", () => {
  it("charts albums and the lead artists of the songs, leaving out compilations", async () => {
    const long = "A".repeat(70);
    const web = webOf((url) => {
      if (url.includes("/gb/music/most-played/100/albums.json")) {
        return {
          feed: {
            results: [aResult("1", "Album", "Artist"), aResult("2", "Hits", "Various Artists")],
          },
        };
      }

      return url.includes("/gb/music/most-played/100/songs.json")
        ? {
            feed: {
              results: [
                aResult(
                  "3",
                  "Song",
                  "Drake feat. Rihanna",
                  "https://music.apple.com/gb/artist/drake/10",
                ),
                aResult("4", "Other", "Drake", "https://music.apple.com/gb/artist/drake/10"),
                aResult("5", "Mix", "Various Artists"),
                aResult("6", "Long", long, "https://music.apple.com/gb/artist/long/11"),
              ],
            },
          }
        : null;
    });

    await expect(readAppleCharts(web, "GB", 0)).resolves.toEqual({
      albums: [
        {
          id: "apple-1",
          title: "Album",
          artist: "Artist",
          coverUrl: "https://example.test/art/600x600bb.jpg",
        },
      ],
      artists: [
        {
          id: "apple-artist:Drake",
          name: "Drake",
          pictureUrl: artistPictureUrl("Drake", null, "10"),
        },
        { id: "apple-artistid:11", name: long, pictureUrl: artistPictureUrl(long, null, "11") },
      ],
    });
  });
});
