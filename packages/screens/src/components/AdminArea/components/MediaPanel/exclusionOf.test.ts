import { describe, expect, it } from "vitest";
import { exclusionOf } from "@ValenceScreens/components/AdminArea/components/MediaPanel/exclusionOf";
import { gatherTitles } from "@ValenceScreens/components/AdminArea/components/MediaPanel/gatherTitles";
import type { MediaSummary } from "@ValenceContracts/schemas/Library";

const EPISODE: MediaSummary = {
  id: "one",
  libraryId: "library-1",
  title: "Pilot",
  year: 2020,
  durationSeconds: 1800,
  width: 1920,
  height: 1080,
  videoCodec: "h264",
  videoRange: "SDR",
  addedAt: "2026-01-01T00:00:00.000Z",
  hasPoster: true,
  hasBackdrop: true,
  hasLogo: false,
  seriesId: "show",
  seriesTitle: "Show",
  seasonNumber: 1,
  episodeNumber: 1,
};

describe("exclusionOf", () => {
  it("counts the excluded files of a title read from its files", () => {
    const [show] = gatherTitles([EPISODE, { ...EPISODE, id: "two", episodeNumber: 2 }]);

    expect(show === undefined ? null : exclusionOf(show, new Set(["two"]))).toEqual({
      excluded: 1,
      files: 2,
    });
  });
});
