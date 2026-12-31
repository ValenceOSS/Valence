import { afterEach, describe, expect, it, vi } from "vitest";
import { saveMusicPreferences } from "@ValenceClient/music/saveMusicPreferences";

const CHOSEN = {
  country: "SE",
  homeCountry: "SE",
  order: [],
  hidden: [],
  hero: "off",
  heroLeavesOutRequests: true,
  blockedArtists: [],
  blockedGenres: [],
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("saveMusicPreferences", () => {
  it("sends only what changed, and answers with everything chosen now", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(Response.json(CHOSEN)));

    vi.stubGlobal("fetch", fetchMock);

    await expect(saveMusicPreferences({ country: "SE", hero: "off" })).resolves.toEqual(CHOSEN);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/music/preferences",
      expect.objectContaining({ method: "PATCH", body: '{"country":"SE","hero":"off"}' }),
    );
  });

  it("answers nothing where the server turned the change down", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(null, { status: 400 }))),
    );

    await expect(saveMusicPreferences({ country: "SE" })).resolves.toBeNull();
  });

  it("answers nothing where the server could not be reached", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("offline"))),
    );

    await expect(saveMusicPreferences({ country: "SE" })).resolves.toBeNull();
  });
});
