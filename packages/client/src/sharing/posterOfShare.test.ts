import { describe, expect, it } from "vitest";
import type { Share } from "@ValenceContracts/schemas/Share";
import { posterOfShare } from "@ValenceClient/sharing/posterOfShare";

const A_SHARE: Share = {
  id: "00000000-0000-4000-8000-00000000005a",
  kind: "item",
  mediaId: "00000000-0000-4000-8000-00000000005b",
  seriesId: null,
  bookId: null,
  artworkMediaId: "00000000-0000-4000-8000-00000000005b",
  title: "Arrival",
  createdAt: "2026-09-23T10:00:00.000Z",
  expiresAt: null,
  viewCap: null,
  views: 0,
  isRevoked: false,
  episode: null,
  isSpent: false,
};

describe("posterOfShare", () => {
  it("is the poster of what the link opens", () => {
    expect(posterOfShare(A_SHARE)).toContain("/api/media/00000000-0000-4000-8000-00000000005b/");
    expect(posterOfShare(A_SHARE)).toContain("poster");
  });

  it("is a book's cover for a book", () => {
    expect(
      posterOfShare({
        ...A_SHARE,
        kind: "book",
        bookId: "b1",
        artworkMediaId: null,
        mediaId: null,
      }),
    ).toBe("/api/books/b1/cover");
  });

  it("is nothing where there is no picture", () => {
    expect(posterOfShare({ ...A_SHARE, artworkMediaId: null })).toBeNull();
  });
});
