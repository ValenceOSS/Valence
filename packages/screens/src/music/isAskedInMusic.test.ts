import { describe, expect, it } from "vitest";
import { isAskedInMusic } from "@ValenceScreens/music/isAskedInMusic";

describe("isAskedInMusic", () => {
  it("opens an artist or album as a page of the music section", () => {
    expect(isAskedInMusic("music", "artist:deezer-13")).toBe(true);
    expect(isAskedInMusic("music", "album:deezer-7")).toBe(true);
  });

  it("leaves a film, or anything asked for elsewhere, to its dialog", () => {
    expect(isAskedInMusic("music", "film:438631")).toBe(false);
    expect(isAskedInMusic("home", "artist:deezer-13")).toBe(false);
    expect(isAskedInMusic("music", null)).toBe(false);
  });
});
