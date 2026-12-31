import { describe, expect, it } from "vitest";
import { aHousehold } from "@ValenceServer/testing/aHousehold";
import { createDatabasePodcastStore } from "@ValenceServer/podcasts/createDatabasePodcastStore";

const STARTING_POSTGRES_MS = 60_000;

const SHOW = {
  key: "itunes:1",
  title: "The Show",
  author: "Someone",
  artworkUrl: "https://example.test/art.jpg",
  feedUrl: "https://example.test/feed.xml",
  genre: "News",
  isFollowed: false,
};

describe("createDatabasePodcastStore", () => {
  it(
    "keeps the shows each profile follows, newest first, until unfollowed",
    async () => {
      const { db } = await aHousehold();
      const store = createDatabasePodcastStore(db);

      await store.follow("pat", SHOW);
      await store.follow("pat", { ...SHOW, title: "The Show, Renamed" });
      await store.follow("sam", { ...SHOW, key: "itunes:2" });

      expect(await store.follows("pat")).toEqual([
        { ...SHOW, title: "The Show, Renamed", genre: null, isFollowed: true },
      ]);

      await store.unfollow("pat", "itunes:1");

      expect(await store.follows("pat")).toEqual([]);
      expect(await store.follows("sam")).toHaveLength(1);
    },
    STARTING_POSTGRES_MS,
  );

  it(
    "keeps how far a profile is through each episode, the last word kept",
    async () => {
      const { db } = await aHousehold();
      const store = createDatabasePodcastStore(db);
      const progress = {
        episodeKey: "e1",
        showKey: "itunes:1",
        positionSeconds: 60,
        durationSeconds: 600,
        isFinished: false,
      };

      await store.keepProgress("pat", progress);
      await store.keepProgress("pat", { ...progress, positionSeconds: 600, isFinished: true });

      const [kept, ...rest] = await store.progress("pat");

      expect(rest).toEqual([]);
      expect(kept).toMatchObject({ ...progress, positionSeconds: 600, isFinished: true });
      expect(Number.isNaN(Date.parse(kept?.updatedAt ?? ""))).toBe(false);
      expect(await store.progress("sam")).toEqual([]);
    },
    STARTING_POSTGRES_MS,
  );
});
