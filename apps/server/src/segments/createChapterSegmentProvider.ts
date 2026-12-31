import type { SegmentCandidate, SegmentProvider } from "@ValenceServer/segments/SegmentProvider";
import type { HeldSegment } from "@ValenceServer/segments/HeldSegment";
import { segmentsFromChapters } from "@ValenceServer/segments/segmentsFromChapters";

/**
 * Finds intros, recaps, credits and previews in the chapters each file names for them, file by file
 * and without reading the file again, so a film or a season too short to compare is marked as well
 * as a long season is.
 *
 * @returns The segment provider.
 */
const createChapterSegmentProvider = (): SegmentProvider => ({
  name: "chapters",

  detect: (group: SegmentCandidate[], onItemDone?: () => void) => {
    const found = new Map<string, HeldSegment[]>();

    for (const item of group) {
      const named = segmentsFromChapters(item.probe.chapters, item.durationSeconds);

      if (named.length > 0) {
        found.set(item.mediaId, named);
      }

      onItemDone?.();
    }

    return Promise.resolve(found);
  },
});

export { createChapterSegmentProvider };
