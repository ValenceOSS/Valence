import { describe, expect, it } from "vitest";
import { someRecentlyPlayed } from "@ValenceScreens/testing/someRecentlyPlayed";
import { recentlyPlayedEntryOf } from "@ValenceScreens/music/recentlyPlayedEntryOf";

describe("recentlyPlayedEntryOf", () => {
  it("names each place, says what it is, and opens it where it lives", () => {
    expect(
      someRecentlyPlayed()
        .map(recentlyPlayedEntryOf)
        .map(({ name, kindName, view }) => ({ name, kindName, view: view.kind })),
    ).toEqual([
      { name: "Pure Heroine", kindName: "Album", view: "album" },
      { name: "Radiohead", kindName: "Artist", view: "artist" },
      { name: "Road trip", kindName: "Playlist", view: "playlist" },
      { name: "Daily Mix 1", kindName: "Mix", view: "mix" },
      { name: "Liked Songs", kindName: "Playlist", view: "liked" },
    ]);
  });

  it("pictures an artist in a circle, a playlist and a mix by their first cover, and liked songs by none", () => {
    const [album, artist, playlist, mix, liked] = someRecentlyPlayed().map(recentlyPlayedEntryOf);

    expect(album?.detail).toBe("Lorde");
    expect(artist?.shape).toBe("round");
    expect(playlist?.artworkUrl).toContain("00000000-0000-4000-8000-00000000a1b1");
    expect(mix?.artworkUrl).toContain("00000000-0000-4000-8000-00000000a1b1");
    expect(liked).toMatchObject({ artworkUrl: null, isLiked: true });
  });
});
