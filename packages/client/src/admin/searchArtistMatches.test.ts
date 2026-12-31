import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { searchArtistMatches } from "@ValenceClient/admin/searchArtistMatches";

const fetchMock = vi.fn<typeof fetch>();

const HIT = {
  kind: "artist",
  musicBrainzId: "00000000-0000-4000-8000-0000000000aa",
  title: "Ossian Grey",
  artist: null,
  disambiguation: null,
  type: null,
  year: 2001,
  coverUrl: null,
};

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("searchArtistMatches", () => {
  it("searches MusicBrainz for the artist one in the library really is", async () => {
    fetchMock.mockResolvedValue(Response.json({ matches: [HIT] }));

    await expect(searchArtistMatches("ossian grey")).resolves.toEqual([HIT]);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/admin/music/artists/matches?q=ossian+grey");
  });
});
