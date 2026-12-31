import { effectiveSegmentsOf } from "@ValenceServer/segments/effectiveSegmentsOf";
import type { SegmentService } from "@ValenceServer/segments/SegmentService";
import type { HeldSegment } from "@ValenceServer/segments/HeldSegment";
import type { VideoChapter } from "@ValenceContracts/schemas/VideoChapter";

type MemoryState = Record<string, HeldSegment[]>;

/**
 * Segments held in memory, so the routes can be exercised without a database.
 *
 * @param state - Every stretch already kept, by item.
 * @param chapters - The chapters each item's file carries.
 * @param seasons - The items of each season, together.
 * @returns The segment service.
 */
const createMemorySegmentService = (
  state: MemoryState = {},
  chapters: Record<string, VideoChapter[]> = {},
  seasons: readonly (readonly string[])[] = [],
): SegmentService & {
  state: MemoryState;
} => ({
  state,

  list: (mediaId) => Promise.resolve(effectiveSegmentsOf(state[mediaId] ?? [])),

  held: (mediaId) => Promise.resolve([...(state[mediaId] ?? [])]),

  replace: (mediaId, segments) => {
    state[mediaId] = [...segments];

    return Promise.resolve();
  },

  chapters: (mediaId) => Promise.resolve(chapters[mediaId] ?? []),

  seasonOf: (mediaId) =>
    Promise.resolve([...(seasons.find((season) => season.includes(mediaId)) ?? [mediaId])]),
});

export type { MemoryState };

export { createMemorySegmentService };
