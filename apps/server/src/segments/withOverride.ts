import type { SegmentKind } from "@ValenceContracts/schemas/MediaSegment";
import type { SegmentSpan } from "@ValenceContracts/schemas/SegmentMarker";
import type { HeldSegment } from "@ValenceServer/segments/HeldSegment";

type Override = SegmentSpan | "turnedOff" | "cleared";

/**
 * Sets, turns off or clears what an administrator marked by hand for one kind of stretch, leaving
 * whatever detection found beneath it to come back once the hand-set one is cleared.
 *
 * @param held - Every stretch kept for a file.
 * @param kind - The kind of stretch.
 * @param override - Where it runs, that the file has none, or that detection decides again.
 * @returns Every stretch to keep for the file.
 */
const withOverride = (
  held: readonly HeldSegment[],
  kind: SegmentKind,
  override: Override,
): HeldSegment[] => {
  const kept = held.filter((one) => one.kind !== kind || one.source !== "manual");

  if (override === "cleared") {
    return kept;
  }

  const span =
    override === "turnedOff"
      ? { startSeconds: 0, endSeconds: 0 }
      : { startSeconds: override.startSeconds, endSeconds: override.endSeconds };

  return [...kept, { kind, ...span, source: "manual" }];
};

export type { Override };

export { withOverride };
