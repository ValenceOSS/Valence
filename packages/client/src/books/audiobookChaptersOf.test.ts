import { describe, expect, it } from "vitest";
import type { BookChapter } from "@ValenceContracts/schemas/Book";
import { audiobookChaptersOf } from "@ValenceClient/books/audiobookChaptersOf";

const aFile = (number: number, extra: Partial<BookChapter> = {}): BookChapter => ({
  id: `00000000-0000-4000-8000-00000000000${number.toString()}`,
  bookId: "00000000-0000-4000-8000-0000000000b0",
  number,
  title: `Part ${number.toString()}`,
  format: "m4b",
  pageCount: null,
  durationSeconds: 600,
  addedAt: "2026-12-01T00:00:00.000Z",
  ...extra,
});

describe("audiobookChaptersOf", () => {
  it("takes the chapters marked inside a file, each as long as it runs", () => {
    const file = aFile(1, {
      marks: [
        { title: "Opening", startSeconds: 0, endSeconds: 90 },
        { title: "The road", startSeconds: 90, endSeconds: 600 },
      ],
    });

    expect(audiobookChaptersOf([file])).toEqual([
      { key: `${file.id}:0`, title: "Opening", durationSeconds: 90 },
      { key: `${file.id}:1`, title: "The road", durationSeconds: 510 },
    ]);
  });

  it("counts a chapter that runs on into the next file once, as long as all of it", () => {
    const one = aFile(1, { marks: [{ title: "The road", startSeconds: 0, endSeconds: 600 }] });
    const two = aFile(2, {
      marks: [
        { title: "The road", startSeconds: 0, endSeconds: 40, continues: true },
        { title: "Home", startSeconds: 40, endSeconds: 600 },
      ],
    });

    expect(audiobookChaptersOf([one, two])).toEqual([
      { key: `${one.id}:0`, title: "The road", durationSeconds: 640 },
      { key: `${two.id}:1`, title: "Home", durationSeconds: 560 },
    ]);
  });

  it("takes each file as a chapter, in order, where none are marked", () => {
    expect(audiobookChaptersOf([aFile(2), aFile(1)]).map(({ title }) => title)).toEqual([
      "Part 1",
      "Part 2",
    ]);
  });

  it("leaves out what is to be read rather than heard", () => {
    expect(audiobookChaptersOf([aFile(1, { format: "epub" })])).toEqual([]);
  });
});
