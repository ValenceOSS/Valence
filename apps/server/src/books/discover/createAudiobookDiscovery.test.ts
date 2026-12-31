import { describe, expect, it, vi } from "vitest";
import { createAudiobookDiscovery } from "@ValenceServer/books/discover/createAudiobookDiscovery";
import type { Book, BookListening } from "@ValenceContracts/schemas/Book";
import type { AudiobookPreferences } from "@ValenceContracts/schemas/AudiobookPreferences";
import type { AudibleBook } from "@ValenceServer/books/discover/AudibleBook";

const NOW = Date.parse("2026-12-04T12:00:00.000Z");

const DAY_MS = 24 * 60 * 60 * 1000;

const aBook = (id: string, title: string, author: string): Book => ({
  id,
  libraryId: "2b6f0cc9-04f0-4f26-9f1a-1d5b2ea92d9f",
  title,
  layout: "audio",
  direction: "leftToRight",
  year: null,
  overview: null,
  genres: null,
  authors: [author],
  narrators: [],
  rating: null,
  hasCover: false,
  chapterCount: 1,
  hasText: false,
  hasAudio: true,
  addedAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
});

const aListening = (book: Book, overrides: Partial<BookListening> = {}): BookListening => ({
  book,
  chapterId: "6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0c01",
  chapterTitle: "Chapter 1",
  positionSeconds: 0,
  heardSeconds: 1000,
  durationSeconds: 1000,
  isFinished: true,
  updatedAt: new Date(NOW - DAY_MS).toISOString(),
  ...overrides,
});

const anAudible = (
  asin: string,
  title: string,
  overrides: Partial<AudibleBook> = {},
): AudibleBook => ({
  asin,
  title,
  authors: ["Brandon Sanderson"],
  narrators: ["Michael Kramer"],
  series: null,
  releaseDate: "2010-01-01",
  runtimeMinutes: 600,
  coverUrl: null,
  genres: ["Fantasy"],
  ...overrides,
});

const inSeries = (position: string) => ({ asin: "S1", name: "Mistborn", position });

const FINAL_EMPIRE = aBook("own-1", "Mistborn: The Final Empire", "Brandon Sanderson");

const M1 = anAudible("M1", "Mistborn", { series: inSeries("1") });
const M2 = anAudible("M2", "The Well of Ascension", { series: inSeries("2") });
const M3 = anAudible("M3", "The Hero of Ages", {
  series: inSeries("3"),
  releaseDate: "2099-01-01",
});
const ELANTRIS = anAudible("E1", "Elantris", {
  series: { asin: "S9", name: "Elantris", position: "1" },
});
const SAME_SERIES = anAudible("X1", "Another", {
  authors: ["Someone"],
  series: { asin: "S1", name: "Mistborn", position: "1" },
});

const NO_PREFERENCES: AudiobookPreferences = { follows: [], hidden: [] };

const discover = (overrides: Partial<Parameters<typeof createAudiobookDiscovery>[0]> = {}) =>
  createAudiobookDiscovery({
    owned: () => Promise.resolve([FINAL_EMPIRE]),
    listened: () => Promise.resolve([aListening(FINAL_EMPIRE)]),
    preferences: NO_PREFERENCES,
    find: () => Promise.resolve(M1),
    series: () => Promise.resolve([M1, M2, M3]),
    similar: () => Promise.resolve([ELANTRIS, SAME_SERIES]),
    byAuthor: (name) =>
      Promise.resolve(name === "Brandon Sanderson" ? [M1, anAudible("W1", "Warbreaker")] : []),
    byNarrator: () => Promise.resolve([anAudible("N1", "Read By Kramer", { authors: ["Other"] })]),
    trending: () =>
      Promise.resolve([
        anAudible("T1", "Popular Romance", { authors: ["R"], genres: ["Romance"] }),
        anAudible("T2", "Popular Fantasy", { authors: ["F"], genres: ["Fantasy"] }),
      ]),
    openLibraryByAuthor: () =>
      Promise.resolve([
        {
          openLibraryId: 5,
          title: "Assassin’s Apprentice",
          author: "Robin Hobb",
          year: 1995,
          coverUrl: null,
        },
      ]),
    now: NOW,
    ...overrides,
  });

describe("createAudiobookDiscovery", () => {
  it("shelves what to hear next from what somebody finished, follows and likes", async () => {
    const found = await discover({
      preferences: {
        follows: [{ kind: "author", key: "Robin Hobb", name: "Robin Hobb" }],
        hidden: [],
      },
    });
    const shelved = found.shelves.map((shelf) => [
      shelf.kind,
      shelf.about,
      shelf.books.map((book) => book.title),
    ]);

    expect(shelved).toEqual([
      ["nextInSeries", null, ["The Well of Ascension"]],
      ["upcoming", null, ["The Hero of Ages"]],
      ["becauseYouFinished", "Mistborn: The Final Empire", ["Elantris", "Another"]],
      ["similarSeries", null, ["Elantris"]],
      ["narrator", "Michael Kramer", ["Read By Kramer"]],
      ["author", "Robin Hobb", ["Assassin’s Apprentice"]],
      ["author", "Brandon Sanderson", ["Warbreaker"]],
      ["trending", null, ["Popular Romance", "Popular Fantasy"]],
    ]);
    expect(found.shelves[0]?.books[0]).toMatchObject({
      key: "M2",
      series: { key: "S1", name: "Mistborn", position: "2" },
      bookId: null,
      openLibraryId: null,
    });
    expect(found.shelves[5]?.books[0]).toMatchObject({ key: "ol:5", openLibraryId: 5 });
  });

  it("follows a series somebody follows even where nothing of it has been heard", async () => {
    const series = vi.fn(() => Promise.resolve([M1, M2]));

    await discover({
      listened: () => Promise.resolve([]),
      preferences: { follows: [{ kind: "series", key: "S7", name: "Followed" }], hidden: [] },
      series,
    });

    expect(series).toHaveBeenCalledWith("S7");
  });

  it("counts a book given up on early against its series and its author", async () => {
    const given = aListening(FINAL_EMPIRE, {
      isFinished: false,
      heardSeconds: 10,
      updatedAt: new Date(NOW - 60 * DAY_MS).toISOString(),
    });
    const series = vi.fn(() => Promise.resolve([M1, M2, M3]));
    const byAuthor = vi.fn(() => Promise.resolve([]));

    const found = await discover({ listened: () => Promise.resolve([given]), series, byAuthor });

    expect(series).not.toHaveBeenCalled();
    expect(byAuthor).not.toHaveBeenCalled();
    expect(found.shelves.some((shelf) => shelf.kind === "nextInSeries")).toBe(false);
  });

  it("leaves out books, authors, narrators and genres somebody has hidden", async () => {
    const found = await discover({
      preferences: {
        follows: [],
        hidden: [
          { kind: "book", key: "e1", name: "Elantris" },
          { kind: "narrator", key: "Michael Kramer", name: "Michael Kramer" },
          { kind: "genre", key: "romance", name: "Romance" },
          { kind: "author", key: "someone", name: "Someone" },
        ],
      },
    });

    const titles = found.shelves.flatMap((shelf) => shelf.books.map((book) => book.title));

    expect(titles).not.toContain("Elantris");
    expect(titles).not.toContain("Another");
    expect(titles).not.toContain("Popular Romance");
    expect(found.shelves.some((shelf) => shelf.kind === "narrator")).toBe(false);
  });

  it("narrows the popular books to the genres somebody hears most, where there are enough", async () => {
    const fantasy = Array.from({ length: 8 }, (_, at) =>
      anAudible(`F${at.toString()}`, `Fantasy ${at.toString()}`, {
        authors: [`F${at.toString()}`],
      }),
    );
    const found = await discover({
      trending: () =>
        Promise.resolve([
          anAudible("R1", "Romance", { authors: ["R"], genres: ["Romance"] }),
          ...fantasy,
        ]),
    });

    const popular = found.shelves.find((shelf) => shelf.kind === "trending");

    expect(popular?.books.map((book) => book.title)).toEqual(fantasy.map((book) => book.title));
  });

  it("shows only books by the exact author on a More from shelf", async () => {
    const byAuthor = () =>
      Promise.resolve([
        anAudible("A1", "Exact", { authors: ["Brandon Sanderson"] }),
        anAudible("A2", "Similar", { authors: ["Brandon Sandersonn"] }),
        anAudible("A3", "Another", { authors: ["Brandon Sandersen"] }),
      ]);
    const found = await discover({ byAuthor });
    const shelf = found.shelves.find(
      (one) => one.kind === "author" && one.about === "Brandon Sanderson",
    );

    expect(shelf?.books.map((book) => book.title)).toEqual(["Exact"]);
  });

  it("keeps the exact author when a similar name deduplicates it first", async () => {
    const byAuthor = () =>
      Promise.resolve([
        anAudible("W0", "Warbreaker", { authors: ["Branden Sanderson"] }),
        anAudible("W1", "Warbreaker", { authors: ["Brandon Sanderson"] }),
      ]);
    const found = await discover({ byAuthor });
    const shelf = found.shelves.find(
      (one) => one.kind === "author" && one.about === "Brandon Sanderson",
    );

    expect(shelf?.books.map((book) => book.key)).toEqual(["W1"]);
  });

  it("does not fill a followed author shelf with a similarly named writer", async () => {
    const found = await discover({
      preferences: {
        follows: [{ kind: "author", key: "Robin Hobb", name: "Robin Hobb" }],
        hidden: [],
      },
      byAuthor: () => Promise.resolve([]),
      openLibraryByAuthor: () =>
        Promise.resolve([
          {
            openLibraryId: 5,
            title: "Assassin’s Apprentice",
            author: "Robin Hobb",
            year: 1995,
            coverUrl: null,
          },
          {
            openLibraryId: 6,
            title: "Another Apprentice",
            author: "Robin Hobbs",
            year: 1996,
            coverUrl: null,
          },
        ]),
    });
    const shelf = found.shelves.find((one) => one.kind === "author" && one.about === "Robin Hobb");

    expect(shelf?.books.map((book) => book.key)).toEqual(["ol:5"]);
  });

  it("leaves a hidden book out of a followed author shelf filled from Open Library", async () => {
    const found = await discover({
      preferences: {
        follows: [{ kind: "author", key: "Robin Hobb", name: "Robin Hobb" }],
        hidden: [{ kind: "book", key: "ol:5", name: "Assassin’s Apprentice" }],
      },
      byAuthor: () => Promise.resolve([]),
      openLibraryByAuthor: () =>
        Promise.resolve([
          {
            openLibraryId: 5,
            title: "Assassin’s Apprentice",
            author: "Robin Hobb",
            year: 1995,
            coverUrl: null,
          },
          {
            openLibraryId: 7,
            title: "Royal Assassin",
            author: "Robin Hobb",
            year: 1996,
            coverUrl: null,
          },
        ]),
    });
    const shelf = found.shelves.find((one) => one.kind === "author" && one.about === "Robin Hobb");

    expect(shelf?.books.map((book) => book.key)).toEqual(["ol:7"]);
  });
});
