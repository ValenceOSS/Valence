import { describe, expect, it } from "vitest";
import { catalogueUrlOf } from "@ValenceServer/playlists/import/catalogueUrlOf";

describe("catalogueUrlOf", () => {
  it("reads the address of an Apple Music or Deezer playlist followed", () => {
    const url = "https://music.apple.com/gb/playlist/x/pl.1";

    expect(catalogueUrlOf(JSON.stringify({ kind: "apple", url }))).toBe(url);
    expect(
      catalogueUrlOf(JSON.stringify({ kind: "deezer", url: "https://www.deezer.com/playlist/1" })),
    ).toBe("https://www.deezer.com/playlist/1");
  });

  it("reads nothing from another source, nothing at all, or something unreadable", () => {
    expect(catalogueUrlOf(JSON.stringify({ kind: "listenbrainz", playlistId: "a" }))).toBeNull();
    expect(catalogueUrlOf(null)).toBeNull();
    expect(catalogueUrlOf("{ not json")).toBeNull();
  });
});
