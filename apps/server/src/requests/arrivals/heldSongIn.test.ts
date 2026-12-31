import { describe, expect, it, vi } from "vitest";
import { heldSongIn } from "@ValenceServer/requests/arrivals/heldSongIn";

const ALBUM = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";

describe("heldSongIn", () => {
  it("finds a song on its album by its title", async () => {
    const songs = vi.fn(() =>
      Promise.resolve(new Map([[`${ALBUM}/joga`, { albumId: "held", quality: "flac" as const }]])),
    );

    expect(await heldSongIn({ songs }, "Jóga", { albumMusicBrainzId: ALBUM })).toEqual({
      albumId: "held",
      quality: "flac",
    });
    expect(songs).toHaveBeenCalledWith([{ releaseGroupId: ALBUM, title: "Jóga", albumId: null }]);
  });

  it("asks first for the copy of the album a request already points at", async () => {
    const songs = vi.fn(() => Promise.resolve(new Map()));

    await heldSongIn({ songs }, "Jóga", { albumMusicBrainzId: ALBUM }, "pointed");

    expect(songs).toHaveBeenCalledWith([
      { releaseGroupId: ALBUM, title: "Jóga", albumId: "pointed" },
    ]);
  });

  it("finds nothing without an album to look on", async () => {
    const songs = vi.fn(() => Promise.resolve(new Map()));

    expect(await heldSongIn({ songs }, "Jóga", null)).toBeUndefined();
    expect(songs).not.toHaveBeenCalled();
  });
});
