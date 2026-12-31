import { describe, expect, it } from "vitest";
import {
  CreatePlaylistSchema,
  PlaylistSummaryReadSchema,
} from "@ValenceContracts/schemas/Playlist";

describe("Playlist", () => {
  it("makes a playlist from a name alone", () => {
    expect(CreatePlaylistSchema.parse({ name: "  Sunday morning " })).toEqual({
      name: "Sunday morning",
    });
  });

  it("refuses a playlist with no name", () => {
    expect(CreatePlaylistSchema.safeParse({ name: "   " }).success).toBe(false);
  });

  it("reads a smart playlist whose rules this version does not know as smart with no rules", () => {
    const read = PlaylistSummaryReadSchema.parse({
      id: "00000000-0000-4000-8000-00000000d0d0",
      name: "From the future",
      description: null,
      isShared: false,
      isOrdered: false,
      isMine: true,
      owner: null,
      entryCount: 1,
      lostCount: 0,
      missingCount: 0,
      durationSeconds: 60,
      artworkAlbumIds: [],
      hasOwnArtwork: false,
      isSmart: true,
      rules: { rules: [{ kind: "moonPhase", is: "full" }], order: "random", limit: 10 },
      updatedAt: "",
    });

    expect(read).toMatchObject({ isSmart: true, rules: null });
  });
});
