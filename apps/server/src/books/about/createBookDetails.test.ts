import { describe, expect, it, vi } from "vitest";
import { createBookDetails } from "@ValenceServer/books/about/createBookDetails";
import type { BookAboutFound } from "@ValenceServer/books/about/BookAboutFound";

/**
 * What a source knows, saying which it is.
 *
 * @param source - The source.
 * @returns What it knows.
 */
const knownBy = (source: BookAboutFound["source"]): BookAboutFound => ({
  source,
  openLibraryId: null,
  overview: null,
  subjects: [],
  firstPublished: null,
  pages: null,
  publishers: [],
  languages: [],
  editions: null,
  rating: null,
  readers: null,
  author: null,
  byAuthor: [],
  alike: [],
});

/**
 * The sources, each knowing the book or not as given.
 *
 * @param knows - Which know it.
 * @returns The sources, as spies.
 */
const sourcesKnowing = (knows: readonly BookAboutFound["source"][]) => ({
  audible: vi.fn(() => Promise.resolve(knows.includes("audible") ? knownBy("audible") : null)),
  hardcover: vi.fn(() =>
    Promise.resolve(knows.includes("hardcover") ? knownBy("hardcover") : null),
  ),
  openLibrary: vi.fn(() =>
    Promise.resolve(knows.includes("openlibrary") ? knownBy("openlibrary") : null),
  ),
});

const BOOK = { title: "Long Way Home", author: "Ada Writer", asin: null };

describe("createBookDetails", () => {
  it("asks Audible first for an audiobook, then Hardcover", async () => {
    const sources = sourcesKnowing(["audible", "hardcover"]);

    expect((await createBookDetails(sources)({ ...BOOK, isHeard: true }))?.source).toBe("audible");
    expect(sources.hardcover).not.toHaveBeenCalled();
  });

  it("asks Hardcover first for a book to read, and Audible only for books like it", async () => {
    const sources = sourcesKnowing(["audible", "hardcover"]);

    expect((await createBookDetails(sources)({ ...BOOK, isHeard: false }))?.source).toBe(
      "hardcover",
    );
    expect(sources.audible).toHaveBeenCalledTimes(1);
  });

  it("asks Open Library only where neither has the book", async () => {
    const sources = sourcesKnowing(["openlibrary"]);
    const read = createBookDetails(sources);

    expect((await read({ ...BOOK, isHeard: true }))?.source).toBe("openlibrary");

    const known = sourcesKnowing(["hardcover", "openlibrary"]);

    await createBookDetails(known)({ ...BOOK, isHeard: true });

    expect(known.openLibrary).not.toHaveBeenCalled();
  });

  it("takes the books like it from Audible for a book Hardcover describes, and none already by the author", async () => {
    const row = (title: string) => ({
      kind: "book" as const,
      id: title,
      title,
      subtitle: null,
      year: null,
      overview: null,
      posterUrl: null,
    });
    const read = createBookDetails({
      hardcover: () =>
        Promise.resolve({ ...knownBy("hardcover"), byAuthor: [row("Another Road")] }),
      audible: () =>
        Promise.resolve({ ...knownBy("audible"), alike: [row("Another Road"), row("Elsewhere")] }),
      openLibrary: () => Promise.resolve(null),
    });
    const found = await read({ ...BOOK, isHeard: false });

    expect(found?.source).toBe("hardcover");
    expect(found?.alike.map((one) => one.title)).toEqual(["Elsewhere"]);
  });

  it("asks Audible only once for an audiobook it does not know but Hardcover does", async () => {
    const sources = sourcesKnowing(["hardcover"]);

    expect((await createBookDetails(sources)({ ...BOOK, isHeard: true }))?.source).toBe(
      "hardcover",
    );
    expect(sources.audible).toHaveBeenCalledOnce();
  });

  it("asks Audible first for anything named by an ASIN", async () => {
    const sources = sourcesKnowing(["audible", "hardcover"]);

    expect(
      (await createBookDetails(sources)({ ...BOOK, asin: "B1", isHeard: false }))?.source,
    ).toBe("audible");
  });
});
