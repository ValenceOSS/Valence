import { describe, expect, it } from "vitest";
import { theTracksArtworkUrl } from "@ValenceScreens/music/theTracksArtworkUrl";

describe("theTracksArtworkUrl", () => {
  it("draws an album matched to MusicBrainz from the Cover Art Archive", () => {
    expect(theTracksArtworkUrl("a-release-group")).toBe(
      "https://coverartarchive.org/release-group/a-release-group/front-500",
    );
  });

  it("gives nothing for an album never matched, rather than the server’s own copy", () => {
    expect(theTracksArtworkUrl(null)).toBeNull();
  });
});
