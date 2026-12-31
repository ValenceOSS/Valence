import { describe, expect, it, vi } from "vitest";
import { checkFollowedSeries } from "@ValenceServer/books/discover/checkFollowedSeries";
import type { AudibleBook } from "@ValenceServer/books/discover/AudibleBook";
import type { AudiobookPreferenceStore } from "@ValenceServer/books/discover/AudiobookPreferenceStore";

const aBook = (asin: string, releaseDate: string | null): AudibleBook => ({
  asin,
  title: `Book ${asin}`,
  authors: ["An Author"],
  narrators: [],
  series: { asin: "S1", name: "The Series", position: null },
  releaseDate,
  runtimeMinutes: null,
  coverUrl: null,
  genres: [],
});

const aStore = (seen: ReadonlyMap<string, string | null>) => {
  const see = vi.fn<AudiobookPreferenceStore["see"]>(() => Promise.resolve());

  return {
    see,
    store: {
      read: vi.fn(),
      follow: vi.fn(),
      unfollow: vi.fn(),
      hide: vi.fn(),
      unhide: vi.fn(),
      followedSeries: vi.fn(() => Promise.resolve([{ seriesAsin: "S1", name: "Followed" }])),
      seen: vi.fn(() => Promise.resolve(seen)),
      see,
    } satisfies AudiobookPreferenceStore,
  };
};

describe("checkFollowedSeries", () => {
  it("tells of each book added to a followed series and each whose date changed", async () => {
    const { store, see } = aStore(
      new Map([
        ["B1", "2020-01-01"],
        ["B2", "2027-05-01"],
      ]),
    );
    const tell = vi.fn(() => Promise.resolve());
    const onEach = vi.fn();
    const books = [aBook("B1", "2020-01-01"), aBook("B2", "2027-06-01"), aBook("B3", null)];

    await expect(
      checkFollowedSeries({ store, series: () => Promise.resolve(books), tell, onEach }),
    ).resolves.toBe(2);

    expect(tell).toHaveBeenCalledWith({
      seriesAsin: "S1",
      series: "The Series",
      asin: "B2",
      title: "Book B2",
      author: "An Author",
      releaseDate: "2027-06-01",
      change: "dated",
    });
    expect(tell).toHaveBeenCalledWith(expect.objectContaining({ asin: "B3", change: "added" }));
    expect(see).toHaveBeenCalledWith("S1", books);
    expect(onEach).toHaveBeenCalledWith(1, 1);
  });

  it("only remembers a series the first time it is looked at, rather than telling of every book", async () => {
    const { store, see } = aStore(new Map());
    const tell = vi.fn(() => Promise.resolve());

    await expect(
      checkFollowedSeries({ store, series: () => Promise.resolve([aBook("B1", null)]), tell }),
    ).resolves.toBe(0);

    expect(tell).not.toHaveBeenCalled();
    expect(see).toHaveBeenCalled();
  });

  it("falls back to the followed name where a book names no series", async () => {
    const { store } = aStore(new Map([["B0", null]]));
    const tell = vi.fn(() => Promise.resolve());
    const loose = { ...aBook("B9", null), series: null, authors: [] };

    await checkFollowedSeries({ store, series: () => Promise.resolve([loose]), tell });

    expect(tell).toHaveBeenCalledWith(
      expect.objectContaining({ series: "Followed", author: null, change: "added" }),
    );
  });
});
