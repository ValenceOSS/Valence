import { describe, expect, it } from "vitest";
import { aTrack } from "@ValenceClient/testing/aTrack";
import { firstOfTheMix } from "@ValenceClient/music/firstOfTheMix";
import type { ArtistTopSong } from "@ValenceContracts/schemas/ArtistTopSongs";

const GONE: ArtistTopSong = {
  title: "Gone",
  album: null,
  seconds: null,
  previewUrl: null,
  coverUrl: null,
  track: null,
};

describe("firstOfTheMix", () => {
  it("keeps the first rows, counting the songs the library does not have", () => {
    const mixed = {
      tracks: [aTrack(1), aTrack(2), aTrack(3), aTrack(4)],
      missing: [
        { before: 1, song: GONE },
        { before: 3, song: GONE },
      ],
    };

    expect(firstOfTheMix(mixed, 3)).toEqual({
      tracks: [aTrack(1), aTrack(2)],
      missing: [{ before: 1, song: GONE }],
    });
    expect(firstOfTheMix(mixed, 5)).toEqual({
      tracks: [aTrack(1), aTrack(2), aTrack(3)],
      missing: mixed.missing,
    });
  });

  it("keeps everything where it fits", () => {
    const mixed = { tracks: [aTrack(1)], missing: [{ before: 1, song: GONE }] };

    expect(firstOfTheMix(mixed, 10)).toEqual(mixed);
  });
});
