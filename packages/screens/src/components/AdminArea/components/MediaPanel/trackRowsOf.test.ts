import { describe, expect, it } from "vitest";
import type { MusicAlbum, MusicTrack } from "@ValenceContracts/schemas/Music";
import { trackRowsOf } from "@ValenceScreens/components/AdminArea/components/MediaPanel/trackRowsOf";

const ALBUM: MusicAlbum = {
  id: "6b1f0000-0000-4000-8000-000000000001",
  libraryId: "6b1f0000-0000-4000-8000-000000000002",
  title: "An Album",
  artist: { id: "6b1f0000-0000-4000-8000-000000000003", name: "An Artist", pictureUrl: null },
  year: 2020,
  genres: [],
  hasArtwork: true,
  isCompilation: false,
  trackCount: 2,
  durationSeconds: 400,
  sizeBytes: 0,
  isExplicit: false,
  addedAt: "2026-12-01T00:00:00.000Z",
};

const trackOf = (
  id: string,
  title: string,
  discNumber: number | null,
  trackNumber: number | null,
): MusicTrack => ({
  id,
  libraryId: ALBUM.libraryId,
  title,
  artists: [ALBUM.artist],
  album: { id: ALBUM.id, title: ALBUM.title, hasArtwork: true, releaseGroupId: null },
  discNumber,
  trackNumber,
  durationSeconds: 185,
  codec: "flac",
  isLossless: true,
  isExplicit: false,
  bitDepth: 16,
  sampleRate: 44_100,
  bitrateKbps: null,
  hasLyrics: false,
  videoKey: null,
  isFavourite: false,
  loudness: null,
});

describe("trackRowsOf", () => {
  it("says the tracks are loading until they are read", () => {
    expect(trackRowsOf(ALBUM, null).map((row) => row.name)).toStrictEqual(["Loading"]);
  });

  it("numbers each track, with no cover, and says how long it is and what it is in", () => {
    const [first] = trackRowsOf(ALBUM, [
      trackOf("t1", "Opening", 1, 1),
      trackOf("t2", "Closing", 1, 2),
    ]);

    expect(first).toMatchObject({
      id: "t1",
      name: "Opening",
      number: "1",
      cover: null,
      place: null,
    });
    expect(first?.detail).toContain("FLAC");
  });

  it("puts the disc first where the album has more than one, and no number where a track has none", () => {
    const rows = trackRowsOf(ALBUM, [
      trackOf("t1", "One", 1, 3),
      trackOf("t2", "Two", 2, 1),
      trackOf("t3", "Three", 2, null),
    ]);

    expect(rows.map((row) => row.number)).toStrictEqual(["1-03", "2-01", undefined]);
  });
});
