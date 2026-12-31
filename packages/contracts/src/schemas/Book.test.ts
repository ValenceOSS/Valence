import { describe, expect, it } from "vitest";
import {
  BOOKMARK_EXCERPT_MOST,
  BOOKMARK_PICTURE_MOST,
  BOOK_DOCUMENT_TAGS,
  BookChapterSchema,
  bookPlaceIn,
  BookSchema,
  directionFor,
  linkToBookPlace,
  ReadingProgressSchema,
  SaveBookmarkSchema,
  SaveReadingProgressSchema,
} from "@ValenceContracts/schemas/Book";

const A_BOOK = {
  id: "3f1b6c9e-1a2b-4c3d-8e4f-5a6b7c8d9e0f",
  libraryId: "4f1b6c9e-1a2b-4c3d-8e4f-5a6b7c8d9e0f",
  title: "Ore wa Gimai ni Uso wo Tsuku",
  layout: "fixed",
  direction: "rightToLeft",
  year: 2022,
  overview: null,
  genres: ["Romance"],
  authors: ["Someone"],
  rating: null,
  posterUrl: null,
  hasCover: true,
  chapterCount: 14,
  addedAt: "2026-08-20T00:00:00.000Z",
  updatedAt: "2026-08-20T00:00:00.000Z",
};

describe("BookSchema", () => {
  it("reads a match state or source it does not know, so an older app still reads the book", () => {
    expect(
      BookSchema.parse({ ...A_BOOK, match: { state: "pending", source: "storygraph" } }).match,
    ).toEqual({ state: "pending", source: "storygraph" });
  });
});

describe("BookChapterSchema", () => {
  it("keeps a half-numbered chapter, which is how an extra is published", () => {
    const read = BookChapterSchema.safeParse({
      id: "5f1b6c9e-1a2b-4c3d-8e4f-5a6b7c8d9e0f",
      bookId: A_BOOK.id,
      number: 10.5,
      title: "Extra",
      format: "cbz",
      pageCount: 20,
      addedAt: "2026-08-20T00:00:00.000Z",
    });

    expect(read.success && read.data.number).toBe(10.5);
  });
});

describe("ReadingProgressSchema", () => {
  it("refuses a fraction outside the text", () => {
    const read = ReadingProgressSchema.safeParse({
      bookId: A_BOOK.id,
      chapterId: "5f1b6c9e-1a2b-4c3d-8e4f-5a6b7c8d9e0f",
      pageNumber: null,
      fraction: 1.5,
      isFinished: false,
      updatedAt: "2026-08-20T00:00:00.000Z",
    });

    expect(read.success).toBe(false);
  });
});

describe("SaveReadingProgressSchema", () => {
  it("takes finishing as not said, since most saves are somebody still reading", () => {
    const read = SaveReadingProgressSchema.safeParse({ pageNumber: 3, fraction: null });

    expect(read.success && read.data.isFinished).toBe(false);
  });
});

const A_CHAPTER_ID = "5f1b6c9e-1a2b-4c3d-8e4f-5a6b7c8d9e0f";

describe("SaveBookmarkSchema", () => {
  it("refuses a bookmark with neither a page nor a fraction", () => {
    const read = SaveBookmarkSchema.safeParse({
      chapterId: A_CHAPTER_ID,
      pageNumber: null,
      fraction: null,
    });

    expect(read.success).toBe(false);
  });

  it("refuses an excerpt or a picture longer than it keeps, or empty", () => {
    const place = { chapterId: A_CHAPTER_ID, pageNumber: null, fraction: 0.5 };

    expect(
      SaveBookmarkSchema.safeParse({ ...place, excerpt: "a".repeat(BOOKMARK_EXCERPT_MOST + 1) })
        .success,
    ).toBe(false);
    expect(
      SaveBookmarkSchema.safeParse({ ...place, picture: "a".repeat(BOOKMARK_PICTURE_MOST + 1) })
        .success,
    ).toBe(false);
    expect(SaveBookmarkSchema.safeParse({ ...place, excerpt: "" }).success).toBe(false);
  });

  it("refuses a fraction past the end of the book", () => {
    expect(
      SaveBookmarkSchema.safeParse({ chapterId: A_CHAPTER_ID, pageNumber: null, fraction: 1.2 })
        .success,
    ).toBe(false);
  });
});

describe("directionFor", () => {
  it("reads a fixed book right to left, which is what manga is", () => {
    expect(directionFor("fixed")).toBe("rightToLeft");
  });

  it("reads flowing text left to right, which is what a novel is", () => {
    expect(directionFor("reflow")).toBe("leftToRight");
  });
});

describe("linkToBookPlace and bookPlaceIn", () => {
  it("writes a place in a book as a link, and reads it back", () => {
    expect(bookPlaceIn(linkToBookPlace(3, "chapter-two"))).toEqual({
      part: 3,
      anchor: "chapter-two",
    });
  });

  it("writes the start of a part with no anchor", () => {
    expect(linkToBookPlace(0, null)).toBe("#valence-part-0");
    expect(bookPlaceIn("#valence-part-0")).toEqual({ part: 0, anchor: null });
  });

  it("reads no place from a link that leads out of the book", () => {
    expect(bookPlaceIn("https://example.com/#valence-part-1")).toBeNull();
    expect(bookPlaceIn("#somewhere")).toBeNull();
  });
});

describe("BOOK_DOCUMENT_TAGS", () => {
  it("lets through nothing that runs or embeds", () => {
    for (const tag of ["script", "iframe", "object", "embed", "style", "form", "input"]) {
      expect(BOOK_DOCUMENT_TAGS).not.toContain(tag);
    }
  });
});
