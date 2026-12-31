import { describe, expect, it } from "vitest";
import {
  isVariousArtists,
  VARIOUS_ARTISTS_MUSICBRAINZ_ID,
} from "@ValenceServer/music/isVariousArtists";

describe("isVariousArtists", () => {
  it.each([
    "Various Artists",
    "various artists",
    "Various",
    "VA",
    "V.A.",
    "V/A",
    "<Various Artists>",
  ])("reads %s as a compilation credit", (name) => {
    expect(isVariousArtists(name, null)).toBe(true);
  });

  it("reads any name tagged with MusicBrainz’s id for many artists as one", () => {
    expect(isVariousArtists("Verschiedene Interpreten", VARIOUS_ARTISTS_MUSICBRAINZ_ID)).toBe(true);
  });

  it.each(["Vanessa", "Various Cruelties", "Ava", "Sleep Token"])("keeps %s an artist", (name) => {
    expect(isVariousArtists(name, null)).toBe(false);
  });
});
