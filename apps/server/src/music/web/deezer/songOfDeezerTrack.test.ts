import { describe, expect, it } from "vitest";
import { songOfDeezerTrack } from "@ValenceServer/music/web/deezer/songOfDeezerTrack";

describe("songOfDeezerTrack", () => {
  it("reads a song from a Deezer track, with or without its album", () => {
    expect(
      songOfDeezerTrack({
        title: "Hit",
        artist: { name: "Artist" },
        album: { title: "Album", cover_medium: "c" },
      }),
    ).toEqual({ title: "Hit", artist: "Artist", album: "Album", coverUrl: "c" });
    expect(songOfDeezerTrack({ title: "Hit", artist: { name: "Artist" }, album: null })).toEqual({
      title: "Hit",
      artist: "Artist",
      album: null,
      coverUrl: null,
    });
  });
});
