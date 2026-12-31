import { describe, expect, it } from "vitest";
import { podcastQueries } from "@ValenceClient/query/podcastQueries";

describe("podcastQueries", () => {
  it("searches only once something is typed", () => {
    expect(podcastQueries.search("  ").enabled).toBe(false);
    expect(podcastQueries.search("news").enabled).toBe(true);
  });

  it("reads the next page of the top podcasts only while there is more", () => {
    const next = podcastQueries.top().getNextPageParam;
    const page = { shows: [], hasMore: true };

    expect(next(page, [page, page], 1, [0, 1])).toBe(2);
    expect(next({ shows: [], hasMore: false }, [page], 0, [0])).toBeUndefined();
  });
});
