import { Button } from "@ValenceLabs/core/components/Button/Button";
import { cn } from "@ValenceLabs/core/functions/cn";
import {
  BAR_LOOKS,
  QUIET_BAR,
} from "@ValenceLabs/core/components/ReleaseTimeline/components/TimelineBar/BAR_LOOKS";
import type { TimelineBarProps } from "@ValenceLabs/core/components/ReleaseTimeline/ReleaseTimeline.types";

/**
 * A show's run along a release timeline, from its first release shown to its last, pressed to open
 * the show: tinted in the colour of where it stands, with a dot on each day something comes out,
 * filled once it is out and hollow while it is still to come. A run that is over is dimmed.
 *
 * @param tone - Where the show stands, which colours the bar.
 * @param left - Where the bar starts along the row, in pixels.
 * @param width - How wide the bar is, in pixels.
 * @param dots - Where each release sits along the bar, and whether it is out.
 * @param isOver - Whether every release on it is out.
 * @param label - What pressing it is read out as.
 * @param onPress - Told it was pressed.
 */
const TimelineBar = ({ tone, left, width, dots, isOver, label, onPress }: TimelineBarProps) => {
  const look = BAR_LOOKS[tone] ?? QUIET_BAR;

  return (
    <div
      data-over={isOver ? "" : undefined}
      className={cn(
        "group/bar absolute top-1/2 h-6 -translate-y-1/2 rounded-[calc(20px*var(--round))] ring-1 ring-inset [transition:filter_0.2s_ease,opacity_0.2s_ease] has-[button:hover]:brightness-125 data-over:opacity-60 motion-reduce:transition-none",
        look.bar,
      )}
      style={{ left: `${left.toString()}px`, width: `${width.toString()}px` }}
    >
      <Button
        variant="plain"
        morph={false}
        tooltip={false}
        aria-label={label}
        onClick={onPress}
        className="absolute inset-0 z-0 rounded-[calc(20px*var(--round))]"
      />
      {dots.map((dot) => (
        <span
          key={dot.id}
          aria-hidden="true"
          data-out={dot.isOut ? "" : undefined}
          className={cn(
            "pointer-events-none absolute top-1/2 size-2 -translate-1/2 rounded-[calc(20px*var(--round))]",
            dot.isOut ? look.out : cn("border-[1.5px] bg-raised", look.coming),
          )}
          style={{ left: `${dot.left.toString()}px` }}
        />
      ))}
    </div>
  );
};
TimelineBar.displayName = "TimelineBar";

export { TimelineBar };
