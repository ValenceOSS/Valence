import { describe, expect, it } from "vitest";
import { aTrack } from "@ValenceClient/testing/aTrack";
import { mixTopSongs } from "@ValenceClient/music/mixTopSongs";
import type { ArtistTopSong } from "@ValenceContracts/schemas/ArtistTopSongs";

const aTopSong = (title: string, track: ArtistTopSong["track"]): ArtistTopSong => ({
  title,
  album: null,
  seconds: null,
  previewUrl: null,
  coverUrl: null,
  track,
});

describe("mixTopSongs", () => {
  it("lists only Deezer’s songs, the library’s copy or a missing song in each place", () => {
    const mixed = mixTopSongs(
      [aTrack(3), aTrack(1)],
      [aTopSong("One", aTrack(1)), aTopSong("Gone", null), aTopSong("Two", aTrack(2))],
    );

    expect(mixed.tracks.map((track) => track.id)).toEqual([aTrack(1).id, aTrack(2).id]);
    expect(mixed.missing).toEqual([{ before: 1, song: aTopSong("Gone", null) }]);
  });

  it("plays the library’s own songs, after Deezer’s, where it has none of Deezer’s", () => {
    expect(mixTopSongs([aTrack(3)], [aTopSong("Gone", null)])).toEqual({
      tracks: [aTrack(3)],
      missing: [{ before: 0, song: aTopSong("Gone", null) }],
    });
  });

  it("lists a song only once, however many times it is found", () => {
    const mixed = mixTopSongs(
      [aTrack(1)],
      [aTopSong("One", aTrack(1)), aTopSong("One (Live)", aTrack(1))],
    );

    expect(mixed.tracks).toHaveLength(1);
  });

  it("is the library’s own songs where Deezer knows none", () => {
    expect(mixTopSongs([aTrack(1), aTrack(2)], [])).toEqual({
      tracks: [aTrack(1), aTrack(2)],
      missing: [],
    });
  });
});
