import { describe, expect, it } from "vitest";
import { aWebThatAnswers } from "@ValenceServer/testing/aWebThatAnswers";
import {
  lookupApplePodcast,
  readApplePodcastChart,
  searchApplePodcasts,
} from "@ValenceServer/podcasts/readApplePodcasts";

const FOUND = {
  results: [
    {
      collectionId: 1,
      collectionName: "The News Agents",
      artistName: "Global",
      artworkUrl600: "https://example.test/600.jpg",
      feedUrl: "https://example.test/feed",
      primaryGenreName: "News",
    },
    { collectionId: 2, collectionName: "Bare" },
    "not a show",
  ],
};

describe("searchApplePodcasts", () => {
  it("reads the shows Apple finds for some words", async () => {
    const web = aWebThatAnswers({ "itunes.apple.com/search": FOUND });

    await expect(searchApplePodcasts(web, "news")).resolves.toEqual([
      {
        key: "itunes:1",
        title: "The News Agents",
        author: "Global",
        artworkUrl: "https://example.test/600.jpg",
        feedUrl: "https://example.test/feed",
        genre: "News",
        isFollowed: false,
      },
      {
        key: "itunes:2",
        title: "Bare",
        author: null,
        artworkUrl: null,
        feedUrl: null,
        genre: null,
        isFollowed: false,
      },
    ]);
    expect(web.json.mock.calls[0]?.[0]).toContain("media=podcast");
  });

  it("reads nothing from an answer that is not a list", async () => {
    await expect(searchApplePodcasts(aWebThatAnswers({}), "news")).resolves.toEqual([]);
  });
});

describe("lookupApplePodcast", () => {
  it("reads one show by its id, or nothing", async () => {
    const web = aWebThatAnswers({ "lookup?id=1": FOUND });

    await expect(lookupApplePodcast(web, "1")).resolves.toMatchObject({ key: "itunes:1" });
    await expect(lookupApplePodcast(aWebThatAnswers({}), "1")).resolves.toBeNull();
  });
});

describe("readApplePodcastChart", () => {
  it("reads a country’s chart, of every kind or of one genre, with large artwork", async () => {
    const web = aWebThatAnswers({
      "toppodcasts/": {
        feed: {
          entry: [
            {
              id: { attributes: { "im:id": "9" } },
              "im:name": { label: "Charted" },
              "im:artist": { label: "Maker" },
              "im:image": [
                { label: "https://example.test/55x55bb.png" },
                { label: "https://example.test/170x170bb.png" },
              ],
              category: { attributes: { label: "Comedy" } },
            },
            { id: { attributes: { "im:id": "10" } }, "im:name": { label: "Plain" } },
            null,
          ],
        },
      },
    });

    await expect(readApplePodcastChart(web, "GB", "1303")).resolves.toEqual([
      {
        key: "itunes:9",
        title: "Charted",
        author: "Maker",
        artworkUrl: "https://example.test/600x600bb.png",
        feedUrl: null,
        genre: "Comedy",
        isFollowed: false,
      },
      {
        key: "itunes:10",
        title: "Plain",
        author: null,
        artworkUrl: null,
        feedUrl: null,
        genre: null,
        isFollowed: false,
      },
    ]);
    expect(web.json.mock.calls[0]?.[0]).toBe(
      "https://itunes.apple.com/gb/rss/toppodcasts/limit=200/genre=1303/json",
    );
  });

  it("asks for every kind without a genre, and reads nothing from a strange answer", async () => {
    const web = aWebThatAnswers({});

    await expect(readApplePodcastChart(web, "US", null)).resolves.toEqual([]);
    expect(web.json.mock.calls[0]?.[0]).toBe(
      "https://itunes.apple.com/us/rss/toppodcasts/limit=200/json",
    );
  });
});
