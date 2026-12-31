import { describe, expect, it } from "vitest";
import { markRequestedSongs } from "@ValenceServer/playlists/markRequestedSongs";
import type { MediaRequest } from "@ValenceContracts/schemas/MediaRequest";
import type { PlaylistEntry } from "@ValenceContracts/schemas/Playlist";

/**
 * A playlist entry for a song the library does not hold.
 */
const aMissingEntry = (title: string, artist: string): PlaylistEntry => ({
  id: crypto.randomUUID(),
  position: 1,
  addedAt: "2026-12-01T00:00:00.000Z",
  item: null,
  missing: { title, artist, album: null, releaseId: null, coverUrl: null },
});

/**
 * A request for one song, standing as given.
 */
const aSongRequest = (
  title: string,
  artistName: string,
  state: MediaRequest["state"] = "searching",
) => ({ kind: "song" as const, state, title, artistName });

describe("markRequestedSongs", () => {
  it("marks a missing song somebody has asked for, however its title is written", () => {
    const [asked, other] = markRequestedSongs(
      [aMissingEntry("Rock and Roll", "The Someones"), aMissingEntry("Another Song", "Someones")],
      [aSongRequest("Rock & Roll", "Someones")],
    );

    expect(asked?.missing?.isRequested).toBe(true);
    expect(other?.missing?.isRequested).toBeUndefined();
  });

  it("leaves an entry the library holds as it is", () => {
    const held: PlaylistEntry = { ...aMissingEntry("Jóga", "Björk"), missing: null };

    expect(markRequestedSongs([held], [aSongRequest("Jóga", "Björk")])).toEqual([held]);
  });
});
