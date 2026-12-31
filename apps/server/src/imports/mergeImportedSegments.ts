import type { HeldSegment } from "@ValenceServer/segments/HeldSegment";
import type { SourceMarker } from "@ValenceServer/imports/SourceReader";

/**
 * Puts markers read from the old server beside what Valence already keeps for an item, replacing
 * only what was imported before, so what Valence found for itself stays beneath them and what
 * somebody set by hand stays above them.
 *
 * @param existing - Every stretch kept for the item now.
 * @param imported - The markers the old server held.
 * @returns The stretches to keep, or null where nothing changes.
 */
const mergeImportedSegments = (
  existing: readonly HeldSegment[],
  imported: readonly SourceMarker[],
): HeldSegment[] | null => {
  let merged = [...existing];
  let changed = false;

  for (const marker of imported) {
    const held = merged.find((one) => one.kind === marker.kind && one.source === "imported");
    const next: HeldSegment = {
      kind: marker.kind,
      startSeconds: Math.max(marker.startSeconds, 0),
      endSeconds: marker.endSeconds,
      source: "imported",
    };

    if (
      held === undefined ||
      Math.abs(held.startSeconds - next.startSeconds) > 0.01 ||
      Math.abs(held.endSeconds - next.endSeconds) > 0.01
    ) {
      merged = [...merged.filter((one) => one !== held), next];
      changed = true;
    }
  }

  return changed ? merged : null;
};

export { mergeImportedSegments };
