import { describe, expect, it, vi } from "vitest";
import { heldMusicOf } from "@ValenceServer/requests/arrivals/heldMusicOf";
import type { MusicQuality } from "@ValenceContracts/schemas/ParsedRelease";

const SONG = {
  recordingId: "1c3b8e0f-5a5d-4c1e-9d6a-2b7f0e3a4c51",
  albumMusicBrainzId: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
  album: "Homogenic",
  place: 2,
  disc: null,
};

const ALBUM = {
  id: SONG.albumMusicBrainzId,
  title: "Homogenic",
  type: "album" as const,
  firstReleased: null,
};

const NOTHING_ELSE = { mediaId: null, episodes: [], folder: null, seasonFolders: [] };

const lookupOf = () => ({
  songs: vi.fn(() =>
    Promise.resolve(
      new Map([
        [`${SONG.albumMusicBrainzId}/joga`, { albumId: "album", quality: "flac" as const }],
      ]),
    ),
  ),
  albumQualities: vi.fn(() =>
    Promise.resolve(new Map<string, MusicQuality>([[SONG.albumMusicBrainzId, "mp3"]])),
  ),
});

describe("heldMusicOf", () => {
  it("tells a song request its song by the recording, not its album", async () => {
    const lookup = lookupOf();

    expect(
      await heldMusicOf(lookup, "song", {
        title: "Jóga",
        song: SONG,
        albums: [ALBUM],
      }),
    ).toEqual({ ...NOTHING_ELSE, albums: [{ id: SONG.recordingId, quality: "flac" }] });
    expect(lookup.albumQualities).not.toHaveBeenCalled();
  });

  it("tells an album request each album held", async () => {
    const lookup = lookupOf();

    expect(
      await heldMusicOf(lookup, "album", {
        title: "Homogenic",
        song: null,
        albums: [ALBUM],
      }),
    ).toEqual({ ...NOTHING_ELSE, albums: [{ id: SONG.albumMusicBrainzId, quality: "mp3" }] });
    expect(lookup.songs).not.toHaveBeenCalled();
  });

  it("tells nothing to a request that is not for music", async () => {
    expect(
      await heldMusicOf(lookupOf(), "film", { title: "Dune", song: null, albums: [] }),
    ).toBeNull();
  });
});
