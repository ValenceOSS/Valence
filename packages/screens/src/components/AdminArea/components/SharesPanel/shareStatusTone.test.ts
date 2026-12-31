import { describe, expect, it } from "vitest";
import { shareStatusTone } from "@ValenceScreens/components/AdminArea/components/SharesPanel/shareStatusTone";
import type { AdminShare } from "@ValenceContracts/schemas/Share";

const NOW = Date.parse("2026-12-06T12:00:00.000Z");

const LINK: AdminShare = {
  id: "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
  kind: "item",
  mediaId: "3f2504e0-4f89-41d3-9a0c-0305e82c3302",
  seriesId: null,
  bookId: null,
  artworkMediaId: null,
  title: "A film",
  episode: null,
  createdAt: "2026-12-01T12:00:00.000Z",
  expiresAt: null,
  viewCap: null,
  views: 0,
  isRevoked: false,
  isSpent: false,
  createdBy: "someone",
  createdByName: "Someone",
  createdByProfileName: null,
};

describe("shareStatusTone", () => {
  it("is green while the link still opens", () => {
    expect(shareStatusTone(LINK, NOW)).toBe("success");
    expect(shareStatusTone({ ...LINK, expiresAt: "2026-12-10T12:00:00.000Z" }, NOW)).toBe(
      "success",
    );
  });

  it("is amber on its last day", () => {
    expect(shareStatusTone({ ...LINK, expiresAt: "2026-12-06T20:00:00.000Z" }, NOW)).toBe(
      "warning",
    );
  });

  it("is grey once it has expired or every open is used", () => {
    expect(shareStatusTone({ ...LINK, expiresAt: "2026-12-05T12:00:00.000Z" }, NOW)).toBe("ended");
    expect(shareStatusTone({ ...LINK, isSpent: true }, NOW)).toBe("ended");
  });

  it("is red where somebody withdrew it, whatever else is true of it", () => {
    expect(shareStatusTone({ ...LINK, isRevoked: true, isSpent: true }, NOW)).toBe("error");
  });
});
