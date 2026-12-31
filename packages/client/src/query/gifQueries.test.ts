import { describe, expect, it } from "vitest";
import { gifQueries } from "@ValenceClient/query/gifQueries";

describe("gifQueries", () => {
  it("keeps the categories and each search under keys of their own", () => {
    expect(gifQueries.categories().queryKey).toEqual(["gifs", "categories"]);
    expect(gifQueries.search(" wave ").queryKey).toEqual(["gifs", "search", "wave"]);
  });

  it("reads the next page only while there is one", () => {
    const { getNextPageParam } = gifQueries.search("wave");

    expect(
      getNextPageParam({ gifs: [], hasMore: true }, [{ gifs: [], hasMore: true }], 1, [1]),
    ).toBe(2);
    expect(
      getNextPageParam({ gifs: [], hasMore: false }, [{ gifs: [], hasMore: false }], 1, [1]),
    ).toBeUndefined();
  });
});
