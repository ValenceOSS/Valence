import { describe, expect, it } from "vitest";
import { booksToAsk } from "@ValenceServer/requests/catalogue/booksToAsk";
import type { AudiobookFound } from "@ValenceServer/books/matching/AudiobookFound";
import type { OpenLibraryBook } from "@ValenceServer/requests/openLibrary/OpenLibraryBook";

const anAudiobook = (overrides: Partial<AudiobookFound>): AudiobookFound => ({
  source: "audible",
  id: "B08G9PRS1K",
  asin: "B08G9PRS1K",
  title: "Project Hail Mary",
  subtitle: null,
  authors: ["Andy Weir"],
  narrators: ["Ray Porter"],
  series: null,
  year: 2021,
  runtimeSeconds: 58_200,
  language: "English",
  publisher: null,
  coverUrl: "https://m.media-amazon.com/hail-mary.jpg",
  isAbridged: false,
  overview: "A lone astronaut wakes up.",
  genres: [],
  ...overrides,
});

const aWork = (overrides: Partial<OpenLibraryBook>): OpenLibraryBook => ({
  openLibraryId: 21_277_329,
  title: "Project Hail Mary",
  author: "Andy Weir",
  year: 2021,
  coverUrl: null,
  ...overrides,
});

describe("booksToAsk", () => {
  it("lists an audiobook Audible sells by its Audible id, to be asked for as it is sold", () => {
    expect(booksToAsk("hail mary", [], [anAudiobook({})])).toEqual([
      {
        kind: "book",
        id: "asin:B08G9PRS1K",
        title: "Project Hail Mary",
        subtitle: "Andy Weir",
        year: 2021,
        overview: "A lone astronaut wakes up.",
        posterUrl: "https://m.media-amazon.com/hail-mary.jpg",
      },
    ]);
  });

  it("lists a book once where Audible and Open Library both know it, as Audible sells it", () => {
    const found = booksToAsk(
      "project hail mary",
      [aWork({}), aWork({ openLibraryId: 2, title: "Artemis" })],
      [anAudiobook({ title: "Project Hail Mary: A Novel" })],
    );

    expect(found.map((book) => book.id)).toEqual(["asin:B08G9PRS1K", "2"]);
  });

  it("keeps works only Open Library knows", () => {
    expect(booksToAsk("dune", [aWork({ openLibraryId: 893, title: "Dune" })], [])).toMatchObject([
      { id: "893", title: "Dune" },
    ]);
  });

  it("leaves out abridged recordings and one of the same book read again", () => {
    const found = booksToAsk(
      "hail mary",
      [],
      [
        anAudiobook({ asin: "B000000001", isAbridged: true }),
        anAudiobook({}),
        anAudiobook({ asin: "B000000002", narrators: ["Somebody Else"] }),
      ],
    );

    expect(found.map((book) => book.id)).toEqual(["asin:B08G9PRS1K"]);
  });

  it("puts the closest title first, whichever catalogue found it", () => {
    const found = booksToAsk(
      "the martian",
      [aWork({ openLibraryId: 5, title: "The Martian", author: "Andy Weir" })],
      [
        anAudiobook({
          asin: "B000000003",
          title: "The Martian Chronicles",
          authors: ["Ray Bradbury"],
        }),
        anAudiobook({ asin: "B000000004", title: "Artemis" }),
      ],
    );

    expect(found.map((book) => book.title)).toEqual([
      "The Martian",
      "The Martian Chronicles",
      "Artemis",
    ]);
  });

  it("finds a book through a typo in its title", () => {
    const found = booksToAsk(
      "mistbron",
      [aWork({ openLibraryId: 9, title: "Elantris", author: "Brandon Sanderson" })],
      [anAudiobook({ asin: "B000000005", title: "Mistborn", authors: ["Brandon Sanderson"] })],
    );

    expect(found[0]?.title).toBe("Mistborn");
  });

  it("finds a book by who reads it", () => {
    const found = booksToAsk(
      "ray porter",
      [aWork({ openLibraryId: 9, title: "Porterhouse Blue", author: "Tom Sharpe" })],
      [anAudiobook({})],
    );

    expect(found[0]?.title).toBe("Project Hail Mary");
  });

  it("finds a book by its series and its author together", () => {
    const found = booksToAsk(
      "sanderson stormlight",
      [aWork({ openLibraryId: 9, title: "Stormlight", author: "Somebody Else" })],
      [
        anAudiobook({
          asin: "B000000006",
          title: "The Way of Kings",
          authors: ["Brandon Sanderson"],
          series: { name: "The Stormlight Archive", position: 1 },
        }),
      ],
    );

    expect(found[0]?.title).toBe("The Way of Kings");
  });
});
