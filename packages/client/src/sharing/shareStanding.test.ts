import { describe, expect, it } from "vitest";
import { shareStanding } from "@ValenceClient/sharing/shareStanding";
import type { Share } from "@ValenceContracts/schemas/Share";

const NOW = Date.parse("2026-08-18T00:00:00.000Z");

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

describe("shareStanding", () => {
  it("says a working link is live, and says so loudly enough to be found", () => {
    expect(shareStanding(share(), NOW)).toEqual({ label: "Live", isLive: true, canWithdraw: true });
  });

  it("says a withdrawn link was withdrawn rather than that it is merely finished", () => {
    expect(shareStanding(share({ isRevoked: true, isSpent: true }), NOW).label).toBe("Revoked");
  });

  it("tells a link that ran out apart from one that was used up", () => {
    const expired = share({ expiresAt: "2020-01-01T00:00:00.000Z", isSpent: true });
    const spent = share({ viewCap: 2, views: 2, isSpent: true });

    expect(shareStanding(expired, NOW).label).toBe("Expired");
    expect(shareStanding(spent, NOW).label).toBe("Limit reached");
  });

  it("calls a link with an end date still ahead of it live", () => {
    expect(shareStanding(share({ expiresAt: "2099-01-01T00:00:00.000Z" }), NOW).label).toBe("Live");
  });

  it("lets a used-up link be withdrawn, since whoever opened it can still watch", () => {
    expect(shareStanding(share({ viewCap: 1, views: 1, isSpent: true }), NOW).canWithdraw).toBe(
      true,
    );
  });

  it("offers nothing to withdraw once a link is withdrawn or has run out", () => {
    expect(shareStanding(share({ isRevoked: true, isSpent: true }), NOW).canWithdraw).toBe(false);
    expect(
      shareStanding(share({ expiresAt: "2020-01-01T00:00:00.000Z", isSpent: true }), NOW)
        .canWithdraw,
    ).toBe(false);
  });
});
