import { describe, expect, it } from "vitest";
import type { Book, BookListening, BookReading } from "@ValenceContracts/schemas/Book";
import { summariseBooks } from "@ValenceServer/history/summariseBooks";

const LATELY = "2026-12-10T12:00:00.000Z";

const LONG_AGO = "2025-01-10T12:00:00.000Z";

const aBook = (n: number, authors: string[] | null): Book => ({
  id: `00000000-0000-4000-8000-${n.toString().padStart(12, "0")}`,
  libraryId: "00000000-0000-4000-8000-0000000000f1",
  title: `Book ${n.toString()}`,
  layout: "reflow",
  direction: "leftToRight",
  year: null,
  overview: null,
  genres: null,
  authors,
  rating: null,
  hasCover: false,
  chapterCount: 1,
  addedAt: LONG_AGO,
  updatedAt: LONG_AGO,
});

const aReading = (
  n: number,
  isFinished: boolean,
  updatedAt = LATELY,
  authors = ["An Author"],
): BookReading => ({
  book: aBook(n, authors),
  chapterId: "00000000-0000-4000-8000-0000000000c1",
  chapterTitle: "One",
  pageNumber: 1,
  pageCount: 10,
  fraction: null,
  isFinished,
  updatedAt,
});

const aListening = (
  n: number,
  {
    isFinished = false,
    heardSeconds = 600,
    updatedAt = LATELY,
    authors = ["A Narrated Author"],
  } = {},
): BookListening => ({
  book: aBook(n, authors),
  chapterId: "00000000-0000-4000-8000-0000000000c1",
  chapterTitle: "One",
  positionSeconds: heardSeconds,
  heardSeconds,
  durationSeconds: 36_000,
  isFinished,
  updatedAt,
});

describe("summariseBooks", () => {
  it("says nothing was read or heard where there is nothing", () => {
    expect(summariseBooks([], [], null)).toEqual({
      booksFinished: 0,
      booksStarted: 0,
      audiobooksFinished: 0,
      secondsListened: 0,
    });
  });

  it("counts the books finished apart from the ones still being read", () => {
    expect(
      summariseBooks([aReading(1, true), aReading(2, false), aReading(3, false)], [], null),
    ).toMatchObject({ booksFinished: 1, booksStarted: 2 });
  });

  it("counts a finished audiobook as all of it heard, and another as far as somebody got", () => {
    expect(
      summariseBooks(
        [],
        [aListening(1, { isFinished: true }), aListening(2, { heardSeconds: 900 })],
        null,
      ),
    ).toMatchObject({ audiobooksFinished: 1, secondsListened: 36_900 });
  });

  it("counts only the books last opened within the range", () => {
    expect(
      summariseBooks(
        [aReading(1, true), aReading(2, true, LONG_AGO)],
        [aListening(3, { updatedAt: LONG_AGO })],
        new Date("2026-12-01T00:00:00.000Z"),
      ),
    ).toMatchObject({ booksFinished: 1, secondsListened: 0 });
  });
});
