import { afterEach, describe, expect, it, vi } from "vitest";
import { aServerAnswering } from "@ValenceClient/testing/aServerAnswering";
import { fetchArtistDiscography } from "@ValenceClient/music/fetchArtistDiscography";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchArtistDiscography", () => {
  it("reads everything an artist has put out", async () => {
    const answer = {
      musicBrainzId: "1882fe91-cdd9-49c9-9956-8e06a3810bd4",
      releases: [
        {
          id: "2c0f0d0b-1b5e-4a0f-9b7e-2f1d3c4b5a69",
          title: "Short n’ Sweet",
          type: "album",
          year: 2024,
          coverUrl: null,
          albumId: "owned",
        },
      ],
    };
    const fetchMock = aServerAnswering(answer);

    await expect(fetchArtistDiscography("artist 1")).resolves.toEqual(answer);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/music/artists/artist%201/discography");
  });
});
