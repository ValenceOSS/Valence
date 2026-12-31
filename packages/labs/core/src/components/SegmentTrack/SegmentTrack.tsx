import { cn } from "@ValenceLabs/core/functions/cn";
import { segmentTrackStyles } from "@ValenceLabs/core/components/SegmentTrack/segmentTrackStyles";
import type { SegmentTrackProps } from "@ValenceLabs/core/components/SegmentTrack/SegmentTrack.types";

/** A named row of small buttons sat in one shared track, the same as a small segmented toggle group, for menus that open from beside one another. */
const SegmentTrack = ({ label, size = "md", children, className }: SegmentTrackProps) => (
  <div role="group" aria-label={label} className={cn(segmentTrackStyles({ size }), className)}>
    {children}
  </div>
);
SegmentTrack.displayName = "SegmentTrack";

export { SegmentTrack };
