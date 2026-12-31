import { SEGMENT_KINDS } from "@ValenceContracts/schemas/MediaSegment";
import { SEGMENT_ORIGINS } from "@ValenceContracts/schemas/SegmentMarker";
import type { MediaSegment } from "@ValenceContracts/schemas/MediaSegment";
import type { HeldSegment } from "@ValenceServer/segments/HeldSegment";

/**
 * Picks, for each kind of stretch, the one a player skips: a marker set by hand over one imported,
 * one imported over one read from the chapters, and that over one heard in the audio, leaving out a
 * kind turned off by hand and telling a detected stretch apart only as detected.
 *
 * @param held - Every stretch kept for a file.
 * @returns The stretches a player skips, in the order they play.
 */
const effectiveSegmentsOf = (held: readonly HeldSegment[]): MediaSegment[] =>
  SEGMENT_KINDS.flatMap((kind) => {
    const chosen = SEGMENT_ORIGINS.flatMap((origin) =>
      held.filter((one) => one.kind === kind && one.source === origin),
    )[0];

    if (chosen === undefined || chosen.endSeconds <= chosen.startSeconds) {
      return [];
    }

    return [
      {
        kind,
        startSeconds: chosen.startSeconds,
        endSeconds: chosen.endSeconds,
        source: chosen.source === "chapter" ? "fingerprint" : chosen.source,
      },
    ];
  }).toSorted((a, b) => a.startSeconds - b.startSeconds);

export { effectiveSegmentsOf };
