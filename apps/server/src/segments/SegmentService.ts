import type { MediaSegment } from "@ValenceContracts/schemas/MediaSegment";
import type { VideoChapter } from "@ValenceContracts/schemas/VideoChapter";
import type { HeldSegment } from "@ValenceServer/segments/HeldSegment";

type SegmentService = {
  list: (mediaId: string) => Promise<MediaSegment[]>;
  held: (mediaId: string) => Promise<HeldSegment[]>;
  replace: (mediaId: string, segments: readonly HeldSegment[]) => Promise<void>;
  chapters: (mediaId: string) => Promise<VideoChapter[]>;
  seasonOf: (mediaId: string) => Promise<string[]>;
};

export type { SegmentService };
