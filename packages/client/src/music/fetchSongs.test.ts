import { afterEach, describe, expect, it, vi } from "vitest";
import { aServerAnswering } from "@ValenceClient/testing/aServerAnswering";
import { fetchSongs } from "@ValenceClient/music/fetchSongs";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchSongs", () => {
  it("reads a page of songs in the order asked", async () => {
    const fetchMock = aServerAnswering({ tracks: [], total: 0, totalSeconds: 0 });

    await expect(
      fetchSongs(
        { sort: "title", order: "asc", q: "  ", genre: null, isLiked: false, quality: null },
        0,
        100,
      ),
    ).resolves.toEqual({ tracks: [], total: 0, totalSeconds: 0 });
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "/api/music/songs?sort=title&order=asc&offset=0&limit=100",
    );
  });

  it("narrows the songs by words, genre, liked songs and quality where asked", async () => {
    const fetchMock = aServerAnswering({ tracks: [], total: 0, totalSeconds: 0 });

    await fetchSongs(
      {
        sort: "plays",
        order: "desc",
        q: " muse ",
        genre: "Rock",
        isLiked: true,
        quality: "lossless",
      },
      100,
      50,
    );

    const asked = new URL(fetchMock.mock.calls[0]?.[0] ?? "", "https://valence.test");

    expect(asked.searchParams.get("q")).toBe("muse");
    expect(asked.searchParams.get("genre")).toBe("Rock");
    expect(asked.searchParams.get("liked")).toBe("true");
    expect(asked.searchParams.get("quality")).toBe("lossless");
    expect(asked.searchParams.get("offset")).toBe("100");
  });
});
