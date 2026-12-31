import { describe, expect, it } from "vitest";
import { mixSummaryOf } from "@ValenceServer/music/mixes/mixSummaryOf";

describe("mixSummaryOf", () => {
  it("counts the songs a mix holds and those in the library, leaving the songs out", () => {
    const summary = mixSummaryOf({
      id: "daily-1",
      kind: "daily",
      title: "Daily Mix 1",
      detail: "",
      trackIds: ["t1", "t2"],
      coverAlbumIds: ["a1"],
      faces: [{ id: "r1", name: "Some Band", albumId: "a1" }],
      suggested: [
        { title: "Elsewhere", artist: "Some Band", album: null, coverUrl: null, before: 1 },
      ],
    });

    expect(summary).toEqual({
      id: "daily-1",
      kind: "daily",
      title: "Daily Mix 1",
      detail: "",
      coverAlbumIds: ["a1"],
      faces: [{ id: "r1", name: "Some Band", albumId: "a1", pictureUrl: null }],
      coverUrls: [],
      trackCount: 3,
      ownedCount: 2,
    });
  });
});
