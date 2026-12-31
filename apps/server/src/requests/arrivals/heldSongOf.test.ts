import { describe, expect, it, vi } from "vitest";
import { heldSongOf } from "@ValenceServer/requests/arrivals/heldSongOf";

const SONG = {
  recordingId: "1c3b8e0f-5a5d-4c1e-9d6a-2b7f0e3a4c51",
  albumMusicBrainzId: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
  album: "Homogenic",
  place: 2,
  disc: null,
};

const NOTHING_ELSE = { mediaId: null, episodes: [], folder: null, seasonFolders: [] };

describe("heldSongOf", () => {
  it("says a song is held, by its recording and at its quality, where its album has it", async () => {
    const songs = vi.fn(() =>
      Promise.resolve(
        new Map([
          [`${SONG.albumMusicBrainzId}/joga`, { albumId: "album", quality: "flac" as const }],
        ]),
      ),
    );

    expect(await heldSongOf({ songs }, { title: "Jóga", song: SONG })).toEqual({
      ...NOTHING_ELSE,
      albums: [{ id: SONG.recordingId, quality: "flac" }],
    });
    expect(songs).toHaveBeenCalledWith([
      { releaseGroupId: SONG.albumMusicBrainzId, title: "Jóga", albumId: null },
    ]);
  });

  it("holds nothing where the album lacks it, or the catalogue named no album", async () => {
    const songs = vi.fn(() => Promise.resolve(new Map()));

    expect(await heldSongOf({ songs }, { title: "Jóga", song: SONG })).toEqual({
      ...NOTHING_ELSE,
      albums: [],
    });
    expect(await heldSongOf({ songs }, { title: "Jóga", song: null })).toEqual({
      ...NOTHING_ELSE,
      albums: [],
    });
  });
});
