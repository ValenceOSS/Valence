import { describe, expect, it, vi } from "vitest";
import { createApp } from "@ValenceServer/App";
import { signUpForTest } from "@ValenceServer/auth/signUpForTest";
import { createMemoryAuth } from "@ValenceServer/auth/createMemoryAuth";
import { createMemoryLibraryService } from "@ValenceServer/library/createMemoryLibraryService";
import { createMemoryPlaybackService } from "@ValenceServer/playback/createMemoryPlaybackService";
import { createMemorySegmentService } from "@ValenceServer/segments/createMemorySegmentService";
import { createMemorySubtitleService } from "@ValenceServer/subtitles/createMemorySubtitleService";
import { createMemoryProfileService } from "@ValenceServer/profiles/createMemoryProfileService";
import { createMemoryWatchProgressService } from "@ValenceServer/progress/createMemoryWatchProgressService";
import { createMemoryFavouriteService } from "@ValenceServer/favourites/createMemoryFavouriteService";
import { createMemoryRatingService } from "@ValenceServer/ratings/createMemoryRatingService";
import { RecentSearchListSchema } from "@ValenceContracts/schemas/RecentSearch";
import type { RealtimePublisher } from "@ValenceServer/realtime/RealtimePublisher";

const BASE = "http://localhost:8420";

const CREDENTIALS = {
  name: "Marques",
  email: "marques@valence.local",
  password: "a-long-enough-password",
};

const build = () => {
  const { auth, settings } = createMemoryAuth();
  const publish = vi.fn<RealtimePublisher["publish"]>();
  const app = createApp({
    auth,
    settings,
    countUsers: () => Promise.resolve(1),
    promoteToAdmin: () => Promise.resolve(null),
    library: createMemoryLibraryService({ libraries: [], media: [] }),
    playback: createMemoryPlaybackService(),
    segments: createMemorySegmentService(),
    subtitles: createMemorySubtitleService({}),
    profiles: createMemoryProfileService(),
    progress: createMemoryWatchProgressService(),
    favourites: createMemoryFavouriteService(),
    ratings: createMemoryRatingService(),
    realtime: { publish, recheck: vi.fn(), recheckAll: vi.fn() },
  });

  return { app, auth, publish };
};

const signedIn = async () => {
  const { app, auth, publish } = build();
  const cookie = await signUpForTest(app, auth, CREDENTIALS);
  const headers = { cookie, origin: BASE };

  const remember = (words: string) =>
    app.request(`${BASE}/api/recent-searches`, {
      method: "POST",
      headers: { ...headers, "content-type": "application/json" },
      body: JSON.stringify({ words }),
    });
  const forget = (path: string) =>
    app.request(`${BASE}/api/recent-searches${path}`, { method: "DELETE", headers });
  const listed = async () =>
    RecentSearchListSchema.parse(
      await (await app.request(`${BASE}/api/recent-searches`, { headers })).json(),
    ).searches.map((one) => one.words);

  return { remember, forget, listed, publish };
};

describe("recent searches over HTTP", () => {
  it("remembers, forgets one and clears all, telling the profile's other screens", async () => {
    const { remember, forget, listed, publish } = await signedIn();

    expect((await remember("dune")).status).toBe(204);
    await remember("AC/DC & friends");

    await expect(listed()).resolves.toEqual(["AC/DC & friends", "dune"]);
    expect(publish).toHaveBeenLastCalledWith(
      "profile",
      { event: "recentSearches" },
      { kind: "profiles", profileIds: [expect.any(String)] },
    );

    await forget(`/entry?words=${encodeURIComponent("AC/DC & friends")}`);

    await expect(listed()).resolves.toEqual(["dune"]);

    await forget("");

    await expect(listed()).resolves.toEqual([]);
    expect(publish).toHaveBeenCalledTimes(4);
  });

  it("refuses somebody who is not signed in, and a search of nothing", async () => {
    const { app } = build();
    const { remember } = await signedIn();

    expect((await app.request(`${BASE}/api/recent-searches`)).status).toBe(401);
    expect((await remember("   ")).status).toBe(400);
  });
});
