import { describe, expect, it } from "vitest";
import { playedFromOf } from "@ValenceClient/music/playedFromOf";

const SONG = {
  album: { id: "album-1", title: "Pure Heroine", hasArtwork: true, releaseGroupId: null },
};

describe("playedFromOf", () => {
  it("names the album, artist or playlist something was started from", () => {
    expect(playedFromOf({ kind: "album", id: "a", name: "A" }, SONG)).toEqual({
      kind: "album",
      id: "a",
    });
    expect(playedFromOf({ kind: "artist", id: "b", name: "B" }, SONG)).toEqual({
      kind: "artist",
      id: "b",
    });
    expect(playedFromOf({ kind: "playlist", id: "c", name: "C" }, SONG)).toEqual({
      kind: "playlist",
      id: "c",
    });
  });

  it("names liked songs, and a mix, radio mixes among them", () => {
    expect(playedFromOf({ kind: "liked", id: null, name: "Liked" }, SONG)).toEqual({
      kind: "liked",
      id: null,
    });
    expect(
      playedFromOf({ kind: "radio", id: "station-1", name: "Station", isMix: true }, SONG),
    ).toEqual({ kind: "mix", id: "station-1" });
  });

  it("counts a song found by searching as its album", () => {
    expect(playedFromOf({ kind: "search", id: null, name: "“lorde”" }, SONG)).toEqual({
      kind: "album",
      id: "album-1",
    });
  });

  it("counts the whole library, a radio started from a song, and no source as nowhere", () => {
    expect(playedFromOf({ kind: "tracks", id: null, name: "Songs" }, SONG)).toBeNull();
    expect(playedFromOf({ kind: "radio", id: "song:1", name: "Radio" }, SONG)).toBeNull();
    expect(playedFromOf(null, SONG)).toBeNull();
  });
});
