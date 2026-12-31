import { describe, expect, it } from "vitest";
import { requestedSongsOf } from "@ValenceServer/playlists/requestedSongsOf";
import type { MediaRequest } from "@ValenceContracts/schemas/MediaRequest";

/**
 * A request for one song, standing as given.
 */
const aSongRequest = (
  title: string,
  artistName: string,
  state: MediaRequest["state"] = "searching",
) => ({ kind: "song" as const, state, title, artistName });

describe("requestedSongsOf", () => {
  it("knows a song somebody has asked for, however its artist and title are written", () => {
    const isRequested = requestedSongsOf([aSongRequest("Rock & Roll", "Someones")]);

    expect(isRequested("The Someones", "Rock and Roll")).toBe(true);
    expect(isRequested("Someones", "Another Song")).toBe(false);
  });

  it("does not count a closed request, or an album by the same name", () => {
    for (const requests of [
      [aSongRequest("Jóga", "Björk", "failed")],
      [aSongRequest("Jóga", "Björk", "refused")],
      [aSongRequest("Jóga", "Björk", "available")],
      [{ ...aSongRequest("Jóga", "Björk"), kind: "album" as const }],
    ]) {
      expect(requestedSongsOf(requests)("Björk", "Jóga")).toBe(false);
    }
  });
});
