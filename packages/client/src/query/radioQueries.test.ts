import { QueryClient } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { aServerAnswering } from "@ValenceClient/testing/aServerAnswering";
import { radioQueries } from "@ValenceClient/query/radioQueries";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("radioQueries", () => {
  it("asks what a station is playing only of a station, and answers nothing of none", async () => {
    const fetchMock = aServerAnswering({ title: "Song" });
    const cache = new QueryClient();

    expect(radioQueries.nowPlaying(null).enabled).toBe(false);
    await expect(cache.fetchQuery(radioQueries.nowPlaying(null))).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();

    expect(radioQueries.nowPlaying("https://example.test/s").enabled).toBe(true);
    await expect(cache.fetchQuery(radioQueries.nowPlaying("https://example.test/s"))).resolves.toBe(
      "Song",
    );
  });
});
