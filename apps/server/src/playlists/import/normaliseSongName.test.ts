import { describe, expect, it } from "vitest";
import { normaliseSongName } from "@ValenceServer/playlists/import/normaliseSongName";

describe("normaliseSongName", () => {
  it("drops what one version of a song adds to its name", () => {
    expect(normaliseSongName("Bohemian Rhapsody - Remastered 2011")).toBe("bohemian rhapsody");
    expect(normaliseSongName("Hey Jude (Live)")).toBe("hey jude");
    expect(normaliseSongName("One Dance (feat. Wizkid & Kyla)")).toBe("one dance");
    expect(normaliseSongName("Song ft. Somebody")).toBe("song");
    expect(normaliseSongName('Song - From "A Film"')).toBe("song");
  });

  it("ignores case, accents, a leading “the” and punctuation, and reads & as and", () => {
    expect(normaliseSongName("The Café!")).toBe("cafe");
    expect(normaliseSongName("Rock & Roll")).toBe("rock and roll");
  });
});
