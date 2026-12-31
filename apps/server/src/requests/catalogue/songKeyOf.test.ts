import { describe, expect, it } from "vitest";
import { songKeyOf } from "@ValenceServer/requests/catalogue/songKeyOf";

describe("songKeyOf", () => {
  it("knows a song on an album however its title is written", () => {
    expect(songKeyOf("homogenic", "Jóga")).toBe(songKeyOf("homogenic", "joga"));
    expect(songKeyOf("homogenic", "Jóga")).not.toBe(songKeyOf("post", "Jóga"));
  });

  it("knows a song tagged with other punctuation than MusicBrainz gives it", () => {
    expect(songKeyOf("album", "Rock and Roll")).toBe(songKeyOf("album", "Rock & Roll"));
    expect(songKeyOf("album", "Re-Offender")).toBe(songKeyOf("album", "Re‐Offender"));
    expect(songKeyOf("album", "The Song")).toBe(songKeyOf("album", "Song"));
  });
});
