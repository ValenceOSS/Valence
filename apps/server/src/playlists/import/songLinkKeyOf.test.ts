import { describe, expect, it } from "vitest";
import { songLinkKeyOf } from "@ValenceServer/playlists/import/songLinkKeyOf";

describe("songLinkKeyOf", () => {
  it("remembers a song by its lead artist and the heart of its title, whatever the case", () => {
    expect(songLinkKeyOf({ artist: "Loreen", title: "Tattoo" })).toBe(
      songLinkKeyOf({ artist: "LOREEN", title: "tattoo" }),
    );
  });

  it("keeps the key short enough to be stored", () => {
    expect(songLinkKeyOf({ artist: "a".repeat(300), title: "b" }).length).toBeLessThanOrEqual(255);
  });
});
