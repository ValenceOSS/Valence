import { describe, expect, it, vi } from "vitest";
import { aLinkedAskerAnswering } from "@ValenceServer/testing/aLinkedAskerAnswering";
import { createLinkedSegments } from "@ValenceServer/linking/content/createLinkedSegments";
import type { SegmentService } from "@ValenceServer/segments/SegmentService";

const INTRO = {
  kind: "intro" as const,
  startSeconds: 0,
  endSeconds: 30,
  source: "fingerprint" as const,
};

const aLocal = () => ({
  list: vi.fn<SegmentService["list"]>(() => Promise.resolve([])),
  held: vi.fn<SegmentService["held"]>(() => Promise.resolve([INTRO])),
  replace: vi.fn<SegmentService["replace"]>(() => Promise.resolve()),
  seasonOf: vi.fn<SegmentService["seasonOf"]>((mediaId) => Promise.resolve([mediaId, "next"])),
  chapters: vi.fn<SegmentService["chapters"]>(() =>
    Promise.resolve([{ title: "Ours", startSeconds: 0, endSeconds: 5 }]),
  ),
});

const linkedTitleOf = (mediaId: string) =>
  Promise.resolve(mediaId === "theirs" ? { serverId: "films", remoteId: "r1" } : null);

describe("createLinkedSegments", () => {
  it("reads a linked title’s intros and credits from the server that found them", async () => {
    const asker = aLinkedAskerAnswering(() => Response.json({ segments: [INTRO] }));

    expect(await createLinkedSegments(aLocal(), linkedTitleOf, asker).list("theirs")).toEqual([
      INTRO,
    ]);
    expect(asker.asked[0]?.route).toBe("/api/media/r1/segments");
  });

  it("reads none where that server cannot be reached", async () => {
    expect(
      await createLinkedSegments(
        aLocal(),
        linkedTitleOf,
        aLinkedAskerAnswering(() => null),
      ).list("theirs"),
    ).toEqual([]);
  });

  it("writes only this server’s own titles’ segments", async () => {
    const local = aLocal();
    const segments = createLinkedSegments(
      local,
      linkedTitleOf,
      aLinkedAskerAnswering(() => null),
    );

    await segments.replace("theirs", [INTRO]);
    await segments.replace("mine", [INTRO]);

    expect(local.replace).toHaveBeenCalledExactlyOnceWith("mine", [INTRO]);
    expect(await segments.list("mine")).toEqual([]);
  });

  it("edits only this server’s own titles’ markers and seasons", async () => {
    const segments = createLinkedSegments(
      aLocal(),
      linkedTitleOf,
      aLinkedAskerAnswering(() => null),
    );

    expect(await segments.held("mine")).toEqual([INTRO]);
    expect(await segments.held("theirs")).toEqual([]);
    expect(await segments.seasonOf("mine")).toEqual(["mine", "next"]);
    expect(await segments.seasonOf("theirs")).toEqual([]);
  });

  it("reads a linked title’s chapters from the server that has the file", async () => {
    const chapter = { title: "Opening", startSeconds: 0, endSeconds: 90 };
    const asker = aLinkedAskerAnswering(() => Response.json({ chapters: [chapter] }));

    expect(await createLinkedSegments(aLocal(), linkedTitleOf, asker).chapters("theirs")).toEqual([
      chapter,
    ]);
    expect(asker.asked[0]?.route).toBe("/api/media/r1/chapters");
  });

  it("reads this server’s own titles’ chapters as they are kept", async () => {
    expect(
      await createLinkedSegments(
        aLocal(),
        linkedTitleOf,
        aLinkedAskerAnswering(() => null),
      ).chapters("mine"),
    ).toEqual([{ title: "Ours", startSeconds: 0, endSeconds: 5 }]);
  });
});
