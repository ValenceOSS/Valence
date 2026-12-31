import { describe, expect, it } from "vitest";
import { canShuffle } from "@ValenceCore/functions/canShuffle";
import type { MediaSummary } from "@ValenceContracts/schemas/Library";

const episodeOf = (id: string, season: number | null, episode: number | null): MediaSummary => ({
  id,
  libraryId: "00000000-0000-4000-8000-000000000000",
  title: id,
  year: 2020,
  durationSeconds: 1800,
  width: 1920,
  height: 1080,
  videoCodec: "h264",
  videoRange: "sdr",
  addedAt: "2026-01-01T00:00:00.000Z",
  hasPoster: false,
  hasBackdrop: false,
  hasLogo: false,
  seriesId: "show",
  seriesTitle: "Show",
  seasonNumber: season,
  episodeNumber: episode,
});

describe("canShuffle", () => {
  it("shuffles a programme of numbered episodes", () => {
    expect(canShuffle([episodeOf("first", 1, 1), episodeOf("second", 1, 2)])).toBe(true);
  });

  it("shuffles one numbered episode beside a special", () => {
    expect(canShuffle([episodeOf("special", 0, 1), episodeOf("first", 1, 1)])).toBe(true);
  });

  it("does not shuffle a programme of specials alone", () => {
    expect(canShuffle([episodeOf("one", 0, 1), episodeOf("two", 0, 2)])).toBe(false);
  });

  it("does not shuffle episodes without numbers", () => {
    expect(canShuffle([episodeOf("one", 1, null), episodeOf("two", 1, null)])).toBe(false);
  });

  it("does not shuffle a single episode", () => {
    expect(canShuffle([episodeOf("first", 1, 1)])).toBe(false);
  });
});
