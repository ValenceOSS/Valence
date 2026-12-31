import { describe, expect, it } from "vitest";
import { isAnAlbumLookup } from "@ValenceServer/music/web/isAnAlbumLookup";

describe("isAnAlbumLookup", () => {
  it("knows MusicBrainz describing a release group or listing its releases", () => {
    expect(isAnAlbumLookup("https://musicbrainz.org/ws/2/release-group/rg-1?fmt=json")).toBe(true);
    expect(
      isAnAlbumLookup("https://musicbrainz.org/ws/2/release?release-group=rg-1&fmt=json"),
    ).toBe(true);
  });

  it("leaves an artist’s whole list of releases and anything else alone", () => {
    expect(isAnAlbumLookup("https://musicbrainz.org/ws/2/release?artist=a-1&fmt=json")).toBe(false);
    expect(isAnAlbumLookup("https://musicbrainz.org/ws/2/artist/a-1?fmt=json")).toBe(false);
    expect(isAnAlbumLookup("https://itunes.apple.com/ws/2/release-group/rg-1")).toBe(false);
  });
});
