import { afterEach, describe, expect, it, vi } from "vitest";
import { aServerAnswering } from "@ValenceClient/testing/aServerAnswering";
import { fetchArtistTopSongs } from "@ValenceClient/music/fetchArtistTopSongs";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchArtistTopSongs", () => {
  it("reads an artist’s most played songs by their name", async () => {
    const answer = {
      songs: [
        {
          title: "Glue",
          album: "Bicep",
          seconds: 268,
          previewUrl: null,
          coverUrl: null,
          track: null,
        },
      ],
    };
    const fetchMock = aServerAnswering(answer);

    await expect(fetchArtistTopSongs("Simon & Garfunkel")).resolves.toEqual(answer);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "/api/music/catalogue/top-songs?artist=Simon+%26+Garfunkel",
    );
  });
});
