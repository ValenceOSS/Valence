import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { matchArtist } from "@ValenceClient/admin/matchArtist";

const fetchMock = vi.fn<typeof fetch>();

const MBID = "00000000-0000-4000-8000-0000000000aa";

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("matchArtist", () => {
  it("says which MusicBrainz artist it is, answering with the artist it now is", async () => {
    fetchMock.mockResolvedValue(Response.json({ artistId: "other" }));

    await expect(matchArtist("kept", MBID)).resolves.toEqual({ artistId: "other" });
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/admin/music/artists/kept/match");
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
      method: "PUT",
      body: JSON.stringify({ musicBrainzId: MBID }),
    });
  });

  it("forgets the match", async () => {
    fetchMock.mockResolvedValue(Response.json({ artistId: "kept" }));

    await expect(matchArtist("kept", null)).resolves.toEqual({ artistId: "kept" });
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe("DELETE");
    expect(fetchMock.mock.calls[0]?.[1]?.body).toBeUndefined();
  });
});
