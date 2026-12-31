import { SEGMENT_KINDS } from "@ValenceContracts/schemas/MediaSegment";
import { DETECTED_ORIGINS } from "@ValenceContracts/schemas/SegmentMarker";
import type { SegmentMarker } from "@ValenceContracts/schemas/SegmentMarker";
import type { HeldSegment } from "@ValenceServer/segments/HeldSegment";

/**
 * Describes each kind of stretch of a file as an administrator edits it: what detection found and
 * where, what was set by hand over it, and whether it was turned off.
 *
 * @param held - Every stretch kept for the file.
 * @returns One marker for every kind of stretch.
 */
const markersOf = (held: readonly HeldSegment[]): SegmentMarker[] =>
  SEGMENT_KINDS.map((kind) => {
    const manual = held.find((one) => one.kind === kind && one.source === "manual");
    const detected = DETECTED_ORIGINS.flatMap((origin) =>
      held.flatMap((one) =>
        one.kind === kind && one.source === origin
          ? [{ startSeconds: one.startSeconds, endSeconds: one.endSeconds, origin }]
          : [],
      ),
    )[0];
    const isTurnedOff = manual !== undefined && manual.endSeconds <= manual.startSeconds;

    return {
      kind,
      detected: detected ?? null,
      manual:
        manual === undefined || isTurnedOff
          ? null
          : { startSeconds: manual.startSeconds, endSeconds: manual.endSeconds },
      isTurnedOff,
    };
  });

export { markersOf };
