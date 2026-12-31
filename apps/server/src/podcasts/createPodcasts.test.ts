import { describe, expect, it, vi } from "vitest";
import { createPodcasts } from "@ValenceServer/podcasts/createPodcasts";
import type { PodcastShow } from "@ValenceContracts/schemas/Podcast";
import type { KeptProgress, PodcastStore } from "@ValenceServer/podcasts/PodcastStore";
import type { PodcastFeed } from "@ValenceServer/podcasts/readPodcastFeed";

const aShow = (n: number, overrides: Partial<PodcastShow> = {}): PodcastShow => ({
  key: `itunes:${n.toString()}`,
  title: `Show ${n.toString()}`,
  author: null,
  artworkUrl: null,
  feedUrl: null,
  genre: null,
  isFollowed: false,
  ...overrides,
});

const FEED: PodcastFeed = {
  title: "From The Feed",
  author: "Feed Author",
  description: "What the show is about.",
  artworkUrl: "https://example.test/art.jpg",
  episodes: [
    {
      key: "e2",
      title: "Episode 2",
      publishedAt: "2026-12-02T00:00:00.000Z",
      durationSeconds: 600,
      audioUrl: "https://example.test/2.mp3",
      artworkUrl: null,
      summary: null,
    },
    {
      key: "e1",
      title: "Episode 1",
      publishedAt: "2026-12-01T00:00:00.000Z",
      durationSeconds: 600,
      audioUrl: "https://example.test/1.mp3",
      artworkUrl: null,
      summary: null,
    },
  ],
};

const aStore = (follows: PodcastShow[] = [], progress: KeptProgress[] = []) =>
  ({
    follows: vi.fn(() => Promise.resolve(follows)),
    follow: vi.fn(() => Promise.resolve()),
    unfollow: vi.fn(() => Promise.resolve()),
    progress: vi.fn(() => Promise.resolve(progress)),
    keepProgress: vi.fn(() => Promise.resolve()),
  }) satisfies PodcastStore;

const options = (overrides: Partial<Parameters<typeof createPodcasts>[0]> = {}) => ({
  store: aStore(),
  search: () => Promise.resolve([]),
  chart: () => Promise.resolve([]),
  lookup: () => Promise.resolve(null),
  feed: () => Promise.resolve(FEED),
  ...overrides,
});

describe("createPodcasts", () => {
  it("marks the shows found that the profile follows", async () => {
    const podcasts = createPodcasts(
      options({
        store: aStore([aShow(1, { isFollowed: true })]),
        search: () => Promise.resolve([aShow(1), aShow(2)]),
      }),
    );

    const found = await podcasts.search("pat", "news");

    expect(found.map((show) => show.isFollowed)).toEqual([true, false]);
  });

  it("pages through the charts, every kind first and then genre by genre, each show once", async () => {
    const chart = vi.fn((genre: string | null) =>
      Promise.resolve(
        genre === null
          ? Array.from({ length: 25 }, (_, at) => aShow(at))
          : Array.from({ length: 25 }, (_, at) => aShow(at + 20)),
      ),
    );
    const podcasts = createPodcasts(options({ chart }));

    const first = await podcasts.top("pat", 0);

    expect(first.shows).toHaveLength(30);
    expect(first.shows[0]?.key).toBe("itunes:0");
    expect(first.hasMore).toBe(true);
    expect(chart).toHaveBeenCalledWith(null);
    expect(chart).toHaveBeenCalledWith("1303");
  });

  it("stops at a chart that comes back empty rather than asking for every genre", async () => {
    const chart = vi.fn((genre: string | null) =>
      Promise.resolve(genre === null ? [aShow(1)] : []),
    );
    const podcasts = createPodcasts(options({ chart }));

    await expect(podcasts.top("pat", 0)).resolves.toEqual({ shows: [aShow(1)], hasMore: false });
    expect(chart).toHaveBeenCalledTimes(2);
  });

  it("pages through one genre’s chart alone where one is asked for", async () => {
    const chart = vi.fn(() => Promise.resolve(Array.from({ length: 40 }, (_, at) => aShow(at))));
    const podcasts = createPodcasts(options({ chart }));

    const second = await podcasts.top("pat", 1, "1303");

    expect(second.shows.map((show) => show.key)).toEqual(
      Array.from({ length: 10 }, (_, at) => `itunes:${(at + 30).toString()}`),
    );
    expect(second.hasMore).toBe(false);
    expect(chart).toHaveBeenCalledTimes(1);
    expect(chart).toHaveBeenCalledWith("1303");
  });

  it("gathers the episodes a profile is partway through and the newest of its shows", async () => {
    const podcasts = createPodcasts(
      options({
        store: aStore(
          [aShow(1, { feedUrl: "https://example.test/feed", isFollowed: true }), aShow(2)],
          [
            {
              episodeKey: "e1",
              showKey: "itunes:1",
              positionSeconds: 120,
              durationSeconds: 600,
              isFinished: false,
              updatedAt: "2026-12-03T00:00:00.000Z",
            },
          ],
        ),
      }),
    );

    const mine = await podcasts.mine("pat");

    expect(mine.shows).toHaveLength(2);
    expect(mine.continuing.map((one) => [one.key, one.positionSeconds, one.showTitle])).toEqual([
      ["e1", 120, "Show 1"],
    ]);
    expect(mine.newest.map((one) => one.key)).toEqual(["e2", "e1"]);
  });

  it("reads a show from its feed, looking it up on Apple where it is not followed", async () => {
    const lookup = vi.fn(() =>
      Promise.resolve(aShow(7, { title: "", feedUrl: "https://example.test/feed" })),
    );
    const podcasts = createPodcasts(options({ lookup }));

    const read = await podcasts.show("pat", "itunes:7");

    expect(lookup).toHaveBeenCalledWith("7");
    expect(read?.show).toMatchObject({
      title: "From The Feed",
      author: "Feed Author",
      artworkUrl: "https://example.test/art.jpg",
      isFollowed: false,
    });
    expect(read?.episodes).toHaveLength(2);
  });

  it("reads nothing of a show with no feed, of a key not Apple’s, or whose feed fails", async () => {
    const noFeed = createPodcasts(options({ lookup: () => Promise.resolve(aShow(7)) }));
    const failing = createPodcasts(
      options({
        lookup: () => Promise.resolve(aShow(7, { feedUrl: "https://example.test/feed" })),
        feed: () => Promise.resolve(null),
      }),
    );

    await expect(noFeed.show("pat", "itunes:7")).resolves.toBeNull();
    await expect(noFeed.show("pat", "other:7")).resolves.toBeNull();
    await expect(failing.show("pat", "itunes:7")).resolves.toBeNull();
  });

  it("follows a show with a feed, and passes unfollowing and progress to the store", async () => {
    const store = aStore();
    const podcasts = createPodcasts(
      options({
        store,
        lookup: (id) =>
          Promise.resolve(
            id === "1" ? aShow(1, { feedUrl: "https://example.test/feed" }) : aShow(2),
          ),
      }),
    );
    const progress = {
      episodeKey: "e1",
      showKey: "itunes:1",
      positionSeconds: 1,
      durationSeconds: 2,
      isFinished: false,
    };

    await expect(podcasts.follow("pat", "itunes:1")).resolves.toBe(true);
    await expect(podcasts.follow("pat", "itunes:2")).resolves.toBe(false);
    await podcasts.unfollow("pat", "itunes:1");
    await podcasts.keepProgress("pat", progress);

    expect(store.follow).toHaveBeenCalledTimes(1);
    expect(store.unfollow).toHaveBeenCalledWith("pat", "itunes:1");
    expect(store.keepProgress).toHaveBeenCalledWith("pat", progress);
  });

  it("finds the address an episode’s sound comes from, through its show’s feed", async () => {
    const podcasts = createPodcasts(
      options({
        store: aStore([aShow(1, { feedUrl: "https://example.test/feed" })]),
      }),
    );

    await expect(podcasts.audioUrlOf("pat", "itunes:1", "e1")).resolves.toBe(
      "https://example.test/1.mp3",
    );
    await expect(podcasts.audioUrlOf("pat", "itunes:1", "gone")).resolves.toBeNull();
    await expect(podcasts.audioUrlOf("pat", "elsewhere", "e1")).resolves.toBeNull();
  });
});
