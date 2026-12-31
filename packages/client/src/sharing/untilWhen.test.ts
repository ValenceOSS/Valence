import { describe, expect, it } from "vitest";
import { untilWhen } from "@ValenceClient/sharing/untilWhen";
import type { Share } from "@ValenceContracts/schemas/Share";

const share = (overrides: Partial<Share> = {}): Share => ({
  id: "share-1",
  kind: "item",
  mediaId: "media-1",
  seriesId: null,
  bookId: null,
  artworkMediaId: null,
  title: "The Thing",
  createdAt: "2026-08-10T09:00:00.000Z",
  expiresAt: null,
  viewCap: null,
  views: 0,
  isRevoked: false,
  episode: null,
  isSpent: false,
  ...overrides,
});

describe("untilWhen", () => {
  it("says when a link with an end date runs out", () => {
    expect(untilWhen(share({ expiresAt: "2099-03-04T15:30:00.000Z" }))).toMatch(/Expires .*2099/);
  });

  it("says a link with nothing to end it lasts until it is withdrawn", () => {
    expect(untilWhen(share())).toBe("Until revoked");
  });

  it("says an allowance is what will end a link that has one and no date", () => {
    expect(untilWhen(share({ viewCap: 3 }))).toBe("Until the open limit is reached");
  });

  it("says whoever opened a used-up link can still watch, and until when", () => {
    expect(untilWhen(share({ viewCap: 1, views: 1, isSpent: true }))).toBe(
      "Anyone who opened it can still watch",
    );
    expect(
      untilWhen(
        share({ viewCap: 1, views: 1, isSpent: true, expiresAt: "2099-03-04T15:30:00.000Z" }),
      ),
    ).toMatch(/Anyone who opened it can still watch until .*2099/);
  });
});
