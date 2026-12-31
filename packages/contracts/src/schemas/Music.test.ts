import { describe, expect, it } from "vitest";
import { MusicTrackSchema } from "@ValenceContracts/schemas/Music";

const TRACK = {
  id: "00000000-0000-4000-8000-000000000001",
  libraryId: "00000000-0000-4000-8000-000000000002",
  title: "Caramel",
  artists: [{ id: "00000000-0000-4000-8000-000000000003", name: "Sleep Token" }],
  album: { id: "00000000-0000-4000-8000-000000000004", title: "Even In Arcadia", hasArtwork: true },
  discNumber: null,
  trackNumber: 5,
  durationSeconds: 300,
  codec: "flac",
  isLossless: true,
  bitDepth: 24,
  sampleRate: 44_100,
  bitrateKbps: 1492,
  hasLyrics: false,
  videoKey: null,
  isFavourite: false,
  loudness: null,
};

describe("Music", () => {
  it("reads an older server, which names no picture or release group, as having neither", () => {
    const track = MusicTrackSchema.parse(TRACK);

    expect(track.album.releaseGroupId).toBeNull();
    expect(track.artists[0]?.pictureUrl).toBeNull();
  });

  it("reads a song from a server that does not say whether it is explicit as clean", () => {
    expect(MusicTrackSchema.parse(TRACK).isExplicit).toBe(false);
  });
});
