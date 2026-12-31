import { afterEach, describe, expect, it, vi } from "vitest";
import { aServerAnswering } from "@ValenceClient/testing/aServerAnswering";
import { fetchMusicReleases } from "@ValenceClient/requests/fetchMusicReleases";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchMusicReleases", () => {
  it("asks for the records coming out and out lately", async () => {
    const fetchMock = aServerAnswering({ releases: [] });

    await expect(fetchMusicReleases()).resolves.toEqual({ releases: [] });

    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/requests/catalogue/music-releases");
  });
});
