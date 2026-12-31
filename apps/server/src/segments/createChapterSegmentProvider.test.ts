import { describe, expect, it, vi } from "vitest";
import { createChapterSegmentProvider } from "@ValenceServer/segments/createChapterSegmentProvider";
import type { SegmentCandidate } from "@ValenceServer/segments/SegmentProvider";

const aFile = (mediaId: string, chapters: SegmentCandidate["probe"]["chapters"]) => ({
  mediaId,
  path: `/media/${mediaId}.mkv`,
  durationSeconds: 1440,
  isComplete: false,
  isCreditsComplete: false,
  probe: {
    container: "mkv",
    durationSeconds: 1440,
    bitrateKbps: null,
    video: null,
    audioStreams: [],
    subtitleStreams: [],
    chapters,
  },
});

describe("createChapterSegmentProvider", () => {
  it("reads each file’s named chapters on their own, counting each file done", async () => {
    const done = vi.fn();
    const found = await createChapterSegmentProvider().detect(
      [
        aFile("named", [
          { title: "Intro", startSeconds: 0, endSeconds: 80 },
          { title: "Story", startSeconds: 80, endSeconds: 1440 },
        ]),
        aFile("unnamed", [{ title: null, startSeconds: 0, endSeconds: 1440 }]),
      ],
      done,
    );

    expect([...found]).toEqual([
      ["named", [{ kind: "intro", startSeconds: 0, endSeconds: 80, source: "chapter" }]],
    ]);
    expect(done).toHaveBeenCalledTimes(2);
  });
});
