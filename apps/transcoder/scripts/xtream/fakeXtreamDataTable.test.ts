import { describe, expect, it } from "vitest";
import { z } from "zod";
import { fakeXtreamDataTable } from "@ValenceTranscoder/xtream/fakeXtreamDataTable";
import { fakeXtreamLineup } from "@ValenceTranscoder/xtream/fakeXtreamLineup";
import { fakeProgrammeAt } from "@ValenceTranscoder/xtream/fakeProgrammeAt";

const NOW = new Date("2026-12-04T10:20:00Z");

const [ARCHIVED, LIVE_ONLY] = fakeXtreamLineup(2, 1, "http://fake").streams;

const ListingsSchema = z.object({
  epg_listings: z.array(
    z.object({
      title: z.string(),
      start: z.string(),
      start_timestamp: z.string(),
      has_archive: z.number(),
      now_playing: z.number(),
    }),
  ),
});

const listingsOf = (body: string) => ListingsSchema.parse(JSON.parse(body)).epg_listings;

describe("fakeXtreamDataTable", () => {
  it("lists three days back for a channel that keeps them, each programme begun inside them there to catch up on", () => {
    const listings = listingsOf(fakeXtreamDataTable(ARCHIVED, NOW, "Europe/London"));
    const kept = listings.filter((listing) => listing.has_archive === 1);

    expect(listings[0]?.start_timestamp).toBe(String(Date.parse("2026-12-01T10:00:00Z") / 1000));
    expect(kept).toHaveLength(72);
    expect(listings.filter((listing) => listing.now_playing === 1)).toHaveLength(1);
  });

  it("writes titles in base64 and the clock in the panel’s time zone", () => {
    const [first] = listingsOf(fakeXtreamDataTable(ARCHIVED, NOW, "America/New_York"));

    expect(Buffer.from(first?.title ?? "", "base64").toString()).toBe(
      fakeProgrammeAt("UK News 1", Date.parse("2026-12-01T10:00:00Z") / (60 * 60 * 1000)).title,
    );
    expect(first?.start).toBe("2026-12-01 05:00:00");
  });

  it("has nothing to catch up on for a channel that keeps no archive, or one there is not", () => {
    expect(
      listingsOf(fakeXtreamDataTable(LIVE_ONLY, NOW, "UTC")).some(
        (listing) => listing.has_archive === 1,
      ),
    ).toBe(false);
    expect(fakeXtreamDataTable(undefined, NOW, "UTC")).toBe('{"epg_listings":[]}');
  });
});
