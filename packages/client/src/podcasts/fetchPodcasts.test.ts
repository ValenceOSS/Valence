import { afterEach, describe, expect, it, vi } from "vitest";
import { aServerAnswering } from "@ValenceClient/testing/aServerAnswering";
import {
  fetchMyPodcasts,
  fetchPodcast,
  fetchTopPodcasts,
  followPodcast,
  keepPodcastProgress,
  searchPodcasts,
} from "@ValenceClient/podcasts/fetchPodcasts";

const SHOW = {
  key: "itunes:1",
  title: "Show",
  author: null,
  artworkUrl: null,
  feedUrl: null,
  genre: null,
  isFollowed: false,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchPodcasts", () => {
  it("searches Apple’s directory for words", async () => {
    const fetchMock = aServerAnswering({ shows: [SHOW] });

    await expect(searchPodcasts("the news")).resolves.toEqual([SHOW]);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/podcasts/search?query=the+news");
  });

  it("reads a page of the top podcasts, saying whether there are more", async () => {
    const fetchMock = aServerAnswering({ shows: [SHOW], hasMore: true });

    await expect(fetchTopPodcasts(2)).resolves.toEqual({ shows: [SHOW], hasMore: true });
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/podcasts/top?page=2");

    aServerAnswering({ shows: [] });

    await expect(fetchTopPodcasts(0)).resolves.toEqual({ shows: [], hasMore: false });
  });

  it("reads a page of one kind of podcast", async () => {
    const fetchMock = aServerAnswering({ shows: [SHOW], hasMore: false });

    await fetchTopPodcasts(1, "1303");

    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/podcasts/top?page=1&genre=1303");
  });

  it("reads the profile’s podcasts and one show", async () => {
    aServerAnswering({ shows: [], continuing: [], newest: [] });

    await expect(fetchMyPodcasts()).resolves.toEqual({ shows: [], continuing: [], newest: [] });

    const fetchMock = aServerAnswering({ show: SHOW, episodes: [] });

    await expect(fetchPodcast("itunes:1")).resolves.toEqual({
      show: SHOW,
      about: null,
      episodes: [],
    });
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/podcasts/shows/itunes%3A1");
  });

  it("follows and unfollows a show, saying whether the server agreed", async () => {
    const fetchMock = aServerAnswering(null, 204);

    await expect(followPodcast("itunes:1", true)).resolves.toBe(true);
    await expect(followPodcast("itunes:1", false)).resolves.toBe(true);
    expect(fetchMock.mock.calls.map((call) => call[1]?.method)).toEqual(["PUT", "DELETE"]);

    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("offline"))),
    );

    await expect(followPodcast("itunes:1", true)).resolves.toBe(false);
  });

  it("keeps how far through an episode somebody is, quietly where the server is away", async () => {
    const fetchMock = aServerAnswering(null, 204);
    const progress = {
      episodeKey: "e1",
      showKey: "itunes:1",
      positionSeconds: 10,
      durationSeconds: 100,
      isFinished: false,
    };

    await keepPodcastProgress(progress);

    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
      method: "PUT",
      body: JSON.stringify(progress),
    });

    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("offline"))),
    );

    await expect(keepPodcastProgress(progress)).resolves.toBeUndefined();
  });
});
