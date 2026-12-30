import { describe, expect, it } from "vitest";
import { scoredSubjectOf } from "./scoredSubjectOf";

describe("scoredSubjectOf", () => {
  it("takes what a score needs, with nobody named where nobody is", () => {
    expect(
      scoredSubjectOf({
        book: {
          id: "6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0002",
          libraryId: "2b6f0cc9-04f0-4f26-9f1a-1d5b2ea92d9f",
          title: "Harbour Lights",
          layout: "audio",
          direction: "leftToRight",
          year: null,
          overview: null,
          genres: null,
          authors: null,
          rating: null,
          hasCover: false,
          chapterCount: 1,
          addedAt: "2026-09-18T00:00:00.000Z",
          updatedAt: "2026-09-18T00:00:00.000Z",
        },
        seconds: 200,
        files: [],
        asin: "B000000001",
        chapters: [],
      }),
    ).toEqual({
      title: "Harbour Lights",
      authors: [],
      narrators: [],
      seconds: 200,
      asin: "B000000001",
    });
  });
});
