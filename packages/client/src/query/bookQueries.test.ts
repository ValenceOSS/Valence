import { describe, expect, it, vi } from "vitest";
import { bookQueries } from "@ValenceClient/query/bookQueries";

const books = vi.hoisted(() => ({
  fetchBook: vi.fn(),
  fetchBookContents: vi.fn(),
  fetchBookDocument: vi.fn(),
  fetchBooks: vi.fn(),
  fetchReading: vi.fn(),
  fetchReadingProgress: vi.fn(),
  findBooks: vi.fn(),
}));

const listening = vi.hoisted(() => ({
  fetchListening: vi.fn(),
  fetchListeningProgress: vi.fn(),
}));

const bookmarks = vi.hoisted(() => ({ fetchBookmarks: vi.fn() }));

vi.mock("@ValenceClient/books/fetchBooks", () => books);
vi.mock("@ValenceClient/books/fetchListening", () => listening);
vi.mock("@ValenceClient/books/fetchBookmarks", () => bookmarks);

describe("bookQueries", () => {
  it("keeps every book query under one key, so a scan can refresh them all", () => {
    const keys = [
      bookQueries.inLibrary("l").queryKey,
      bookQueries.one("b").queryKey,
      bookQueries.progress("b").queryKey,
      bookQueries.bookmarks("b").queryKey,
      bookQueries.contents("b", "c").queryKey,
      bookQueries.document("b", "c", 0).queryKey,
      bookQueries.find({ search: "austen" }).queryKey,
      bookQueries.reading().queryKey,
      bookQueries.listening().queryKey,
      bookQueries.listeningPlace("b").queryKey,
    ];

    for (const key of keys) {
      expect(key[0]).toBe(bookQueries.key[0]);
    }
  });

  it("asks the same question of the same books in any order", () => {
    expect(bookQueries.find({ ids: ["b", "a"] }).queryKey).toEqual(
      bookQueries.find({ ids: ["a", "b"] }).queryKey,
    );
  });

  it("asks nothing for no books at all", () => {
    expect(bookQueries.find({ ids: [] }).enabled).toBe(false);
  });

  it("tells one part of a book from the next", () => {
    expect(bookQueries.document("b", "c", 1).queryKey).not.toEqual(
      bookQueries.document("b", "c", 2).queryKey,
    );
  });
});
