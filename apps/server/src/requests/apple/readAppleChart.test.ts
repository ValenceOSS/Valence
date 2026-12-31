import { describe, expect, it } from "vitest";
import { readAppleChart } from "@ValenceServer/requests/apple/readAppleChart";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const webOf = (answer: (url: string) => JsonValue | null): MusicWeb => ({
  json: (url) => Promise.resolve(answer(url)),
  bytes: () => Promise.resolve(null),
  text: () => Promise.resolve(null),
});

describe("readAppleChart", () => {
  it("reads the most played albums of a country from Apple’s chart", async () => {
    const web = webOf((url) =>
      url === "https://rss.marketingtools.apple.com/api/v2/gb/music/most-played/100/albums.json"
        ? {
            feed: {
              results: [
                {
                  id: "1",
                  name: "Album",
                  artistName: "Artist",
                  artistUrl: "https://music.apple.com/gb/artist/the-artist/99",
                  artworkUrl100: "https://example.test/100x100bb.jpg",
                },
                { id: "2", name: "Other", artistName: "Someone", artworkUrl100: null },
                { broken: true },
              ],
            },
          }
        : null,
    );

    await expect(readAppleChart(web, "gb", 0, "albums")).resolves.toEqual([
      {
        id: "1",
        title: "Album",
        artist: "Artist",
        artistId: "99",
        artistSlug: "the-artist",
        album: null,
        artworkUrl: "https://example.test/100x100bb.jpg",
      },
      {
        id: "2",
        title: "Other",
        artist: "Someone",
        artistId: null,
        artistSlug: null,
        album: null,
        artworkUrl: null,
      },
    ]);
  });

  it("reads the top songs of a genre from Apple’s older feed", async () => {
    const web = webOf((url) =>
      url === "https://itunes.apple.com/us/rss/topsongs/limit=100/genre=18/json"
        ? {
            feed: {
              entry: [
                {
                  "im:name": { label: "Song" },
                  "im:artist": {
                    label: "Rapper",
                    attributes: { href: "https://music.apple.com/us/artist/rapper/5" },
                  },
                  "im:image": [{ label: "small" }, { label: "large" }],
                  "im:collection": { "im:name": { label: "Record" } },
                  id: { attributes: { "im:id": "77" } },
                },
                {
                  "im:name": { label: "Lone" },
                  "im:artist": { label: "Nobody" },
                  "im:image": [],
                  "im:collection": null,
                  id: { attributes: { "im:id": "78" } },
                },
                null,
              ],
            },
          }
        : null,
    );

    await expect(readAppleChart(web, "us", 18, "songs")).resolves.toEqual([
      {
        id: "77",
        title: "Song",
        artist: "Rapper",
        artistId: "5",
        artistSlug: "rapper",
        album: "Record",
        artworkUrl: "large",
      },
      {
        id: "78",
        title: "Lone",
        artist: "Nobody",
        artistId: null,
        artistSlug: null,
        album: null,
        artworkUrl: null,
      },
    ]);
  });

  it("reads nothing where Apple did not answer", async () => {
    await expect(
      readAppleChart(
        webOf(() => null),
        "gb",
        0,
        "songs",
      ),
    ).resolves.toEqual([]);
    await expect(
      readAppleChart(
        webOf(() => null),
        "gb",
        14,
        "songs",
      ),
    ).resolves.toEqual([]);
  });
});
