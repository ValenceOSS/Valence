import { OpenAPIHono } from "@hono/zod-openapi";
import { createEpisodesHeard } from "@ValenceServer/screenTime/createEpisodesHeard";
import type { EpisodesHeard } from "@ValenceServer/screenTime/createEpisodesHeard";
import type { ScreenTimeClock } from "@ValenceServer/screenTime/createScreenTimeClock";
import { afterEach, describe, expect, it, vi } from "vitest";
import { servePodcasts } from "@ValenceServer/api/servePodcasts";
import type { Podcasts } from "@ValenceServer/podcasts/createPodcasts";

const SHOW = {
  key: "itunes:1",
  title: "Show",
  author: null,
  artworkUrl: null,
  feedUrl: null,
  genre: null,
  isFollowed: false,
};

const somePodcasts = (): Podcasts => ({
  search: vi.fn(() => Promise.resolve([SHOW])),
  top: vi.fn(() => Promise.resolve({ shows: [SHOW], hasMore: false })),
  mine: vi.fn(() => Promise.resolve({ shows: [], continuing: [], newest: [] })),
  show: vi.fn((_profileId: string, key: string) =>
    Promise.resolve(key === "itunes:1" ? { show: SHOW, about: null, episodes: [] } : null),
  ),
  follow: vi.fn((_profileId: string, key: string) => Promise.resolve(key === "itunes:1")),
  unfollow: vi.fn(() => Promise.resolve()),
  keepProgress: vi.fn(() => Promise.resolve()),
  audioUrlOf: vi.fn(() => Promise.resolve(null)),
});

const aServer = (
  podcasts: Podcasts | undefined,
  screenTime: { clock?: Pick<ScreenTimeClock, "mayStart">; heard?: EpisodesHeard } = {},
) => {
  const app = new OpenAPIHono();

  servePodcasts(app, {
    podcasts,
    readProfileId: (headers) => Promise.resolve(headers.get("x-profile")),
    screenTimeClock: screenTime.clock,
    episodesHeard: screenTime.heard,
  });

  return app;
};

const AS_PAT = { headers: { "x-profile": "pat" } };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("servePodcasts", () => {
  it("searches, charts and lists a profile’s podcasts", async () => {
    const podcasts = somePodcasts();
    const app = aServer(podcasts);

    expect(await (await app.request("/api/podcasts/search?query=news", AS_PAT)).json()).toEqual({
      shows: [SHOW],
    });
    expect(podcasts.search).toHaveBeenCalledWith("pat", "news");
    expect(await (await app.request("/api/podcasts/top?page=2", AS_PAT)).json()).toEqual({
      shows: [SHOW],
      hasMore: false,
    });
    expect(podcasts.top).toHaveBeenCalledWith("pat", 2, undefined);
    expect((await app.request("/api/podcasts/top?genre=1303", AS_PAT)).status).toBe(200);
    expect(podcasts.top).toHaveBeenCalledWith("pat", 0, "1303");
    expect((await app.request("/api/podcasts/top?genre=comedy", AS_PAT)).status).toBe(400);
    expect((await app.request("/api/podcasts/mine", AS_PAT)).status).toBe(200);
  });

  it("reads one show, and says so where it cannot be read", async () => {
    const app = aServer(somePodcasts());

    expect((await app.request("/api/podcasts/shows/itunes%3A1", AS_PAT)).status).toBe(200);
    expect((await app.request("/api/podcasts/shows/nope", AS_PAT)).status).toBe(404);
  });

  it("follows, unfollows and keeps progress", async () => {
    const podcasts = somePodcasts();
    const app = aServer(podcasts);

    expect(
      (await app.request("/api/podcasts/shows/itunes%3A1/follow", { ...AS_PAT, method: "PUT" }))
        .status,
    ).toBe(204);
    expect(
      (await app.request("/api/podcasts/shows/nope/follow", { ...AS_PAT, method: "PUT" })).status,
    ).toBe(404);
    expect(
      (await app.request("/api/podcasts/shows/itunes%3A1/follow", { ...AS_PAT, method: "DELETE" }))
        .status,
    ).toBe(204);

    const progress = {
      episodeKey: "e1",
      showKey: "itunes:1",
      positionSeconds: 10,
      durationSeconds: 100,
      isFinished: false,
    };

    expect(
      (
        await app.request("/api/podcasts/progress", {
          method: "PUT",
          headers: { "x-profile": "pat", "content-type": "application/json" },
          body: JSON.stringify(progress),
        })
      ).status,
    ).toBe(204);
    expect(podcasts.keepProgress).toHaveBeenCalledWith("pat", progress);
  });

  it("turns away anybody not signed in", async () => {
    const app = aServer(somePodcasts());
    const asked: [string, string][] = [
      ["GET", "/api/podcasts/search?query=x"],
      ["GET", "/api/podcasts/top"],
      ["GET", "/api/podcasts/mine"],
      ["GET", "/api/podcasts/shows/a"],
      ["PUT", "/api/podcasts/shows/a/follow"],
      ["DELETE", "/api/podcasts/shows/a/follow"],
      ["GET", "/api/podcasts/audio?url=https://93.184.216.34/e.mp3"],
    ];

    for (const [method, path] of asked) {
      expect((await app.request(path, { method })).status).toBe(401);
    }

    expect(
      (
        await app.request("/api/podcasts/progress", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            episodeKey: "e",
            showKey: "s",
            positionSeconds: 0,
            durationSeconds: 0,
            isFinished: false,
          }),
        })
      ).status,
    ).toBe(401);
  });

  it("passes on an episode’s sound, with the range asked for", async () => {
    const inner = vi.fn(() =>
      Promise.resolve(
        new Response("sound", {
          status: 206,
          headers: {
            "content-type": "audio/mpeg",
            "content-range": "bytes 0-4/5",
            "x-other": "no",
          },
        }),
      ),
    );

    vi.stubGlobal("fetch", inner);

    const app = aServer(somePodcasts());
    const answer = await app.request("/api/podcasts/audio?url=https://93.184.216.34/e.mp3", {
      headers: { "x-profile": "pat", range: "bytes=0-" },
    });

    expect(answer.status).toBe(206);
    expect(answer.headers.get("content-type")).toBe("audio/mpeg");
    expect(answer.headers.get("x-other")).toBeNull();
    expect(answer.headers.get("cache-control")).toBe("no-store");
    expect(await answer.text()).toBe("sound");
  });

  it("notes the episode a profile is listening to for its screen time, until it is finished", async () => {
    const heard = createEpisodesHeard();
    const app = aServer(somePodcasts(), { heard });
    const keep = (isFinished: boolean) =>
      app.request("/api/podcasts/progress", {
        method: "PUT",
        headers: { "x-profile": "pat", "content-type": "application/json" },
        body: JSON.stringify({
          episodeKey: "e1",
          showKey: "itunes:1",
          positionSeconds: 10,
          durationSeconds: 100,
          isFinished,
        }),
      });

    await keep(true);
    expect(heard.of("pat")).toBeNull();

    await keep(false);
    expect(heard.of("pat")).toBe("e1");
  });

  it("names the episode heard by the address it plays from, as playing it through the server does", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response("sound"))),
    );

    const heard = createEpisodesHeard();
    const mayStart = vi.fn<ScreenTimeClock["mayStart"]>(() => Promise.resolve(null));
    const podcasts: Podcasts = {
      ...somePodcasts(),
      audioUrlOf: vi.fn(() => Promise.resolve("https://93.184.216.34/e.mp3")),
    };
    const app = aServer(podcasts, { heard, clock: { mayStart } });

    await app.request("/api/podcasts/progress", {
      method: "PUT",
      headers: { "x-profile": "pat", "content-type": "application/json" },
      body: JSON.stringify({
        episodeKey: "e1",
        showKey: "itunes:1",
        positionSeconds: 10,
        durationSeconds: 100,
        isFinished: false,
      }),
    });
    await app.request("/api/podcasts/audio?url=https://93.184.216.34/e.mp3", AS_PAT);

    expect(podcasts.audioUrlOf).toHaveBeenCalledWith("pat", "itunes:1", "e1");
    expect(heard.of("pat")).toBe("https://93.184.216.34/e.mp3");
    expect(mayStart).toHaveBeenCalledWith("pat", null, "music", heard.of("pat"));
  });

  it("refuses an episode played through the server once screen time is up", async () => {
    const inner = vi.fn(() => Promise.resolve(new Response("sound")));

    vi.stubGlobal("fetch", inner);

    const app = aServer(somePodcasts(), { clock: { mayStart: () => Promise.resolve("up") } });
    const answer = await app.request("/api/podcasts/audio?url=https://93.184.216.34/e.mp3", AS_PAT);

    expect(answer.status).toBe(403);
    expect(inner).not.toHaveBeenCalled();
  });

  it("refuses an episode it cannot play", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response("gone", { status: 404 }))),
    );

    const app = aServer(somePodcasts());

    expect((await app.request("/api/podcasts/audio?url=nonsense", AS_PAT)).status).toBe(400);
    expect(
      (await app.request("/api/podcasts/audio?url=https://127.0.0.1/e.mp3", AS_PAT)).status,
    ).toBe(502);
    expect(
      (await app.request("/api/podcasts/audio?url=https://93.184.216.34/e.mp3", AS_PAT)).status,
    ).toBe(502);
  });

  it("serves nothing where podcasts are not set up", async () => {
    expect((await aServer(undefined).request("/api/podcasts/mine", AS_PAT)).status).toBe(404);
  });
});
