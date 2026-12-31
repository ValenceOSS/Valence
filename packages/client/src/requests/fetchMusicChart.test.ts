import { afterEach, describe, expect, it, vi } from "vitest";
import { aServerAnswering } from "@ValenceClient/testing/aServerAnswering";
import { fetchMusicChart } from "@ValenceClient/requests/fetchMusicChart";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchMusicChart", () => {
  it("reads a chart of albums or artists in a genre", async () => {
    const fetchMock = aServerAnswering({ titles: [], page: 1, hasMore: false });

    await expect(fetchMusicChart("album", 14)).resolves.toEqual({
      titles: [],
      page: 1,
      hasMore: false,
    });

    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "/api/requests/catalogue/music-chart?kind=album&genre=14",
    );
  });

  it("reads the chart of the country asked for", async () => {
    const fetchMock = aServerAnswering({ titles: [], page: 1, hasMore: false });

    await fetchMusicChart("artist", 0, "SE");

    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "/api/requests/catalogue/music-chart?kind=artist&genre=0&country=SE",
    );
  });
});
