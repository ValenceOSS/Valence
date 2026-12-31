import { afterEach, describe, expect, it, vi } from "vitest";
import { aServerAnswering } from "@ValenceClient/testing/aServerAnswering";
import { fetchMusicPreferences } from "@ValenceClient/music/fetchMusicPreferences";

const CHOSEN = {
  country: null,
  homeCountry: "GB",
  order: ["madeForYou"],
  hidden: [],
  hero: null,
  heroLeavesOutRequests: true,
  blockedArtists: [],
  blockedGenres: [],
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchMusicPreferences", () => {
  it("reads what the profile chose for its music", async () => {
    const fetchMock = aServerAnswering(CHOSEN);

    await expect(fetchMusicPreferences()).resolves.toEqual(CHOSEN);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/music/preferences");
  });
});
