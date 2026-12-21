import { useRef, useState, type PointerEvent } from 'react';
import { cn } from '@ValenceLabs/core/functions/cn';
import type { TimelineScrubberProps } from './TimelineScrubber.types';
import { markAt } from './markAt';
import { yearsOf } from './yearsOf';

const STEP = 0.02;
const PAGE = 0.1;

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);

/** A rail of years beside a long timeline: point at it to see which month lies there, press or drag to go straight to it, or use the arrow keys. */
const TimelineScrubber = ({
  marks,
  progress,
  onScrub,
  label = 'Timeline',
  className,
}: TimelineScrubberProps) => {
  const rail = useRef<HTMLDivElement>(null);
  const [pointing, setPointing] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const shareAt = (event: PointerEvent<HTMLDivElement>) => {
    const box = rail.current?.getBoundingClientRect();
    return box === undefined || box.height === 0
      ? 0
      : clamp((event.clientY - box.top) / box.height);
  };
  const shown = pointing ?? (dragging ? progress : null);
  const month = markAt(marks, progress);
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-orientation="vertical"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      aria-valuetext={month?.label}
      className={cn(
        'group/scrub absolute inset-y-3 end-0 z-3 w-16 cursor-ns-resize touch-none select-none [outline:none] focus-visible:[&>[data-rail]]:[outline:var(--focus-ring)]',
        className,
      )}
      data-active={dragging || undefined}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        setDragging(true);
        onScrub(shareAt(event));
      }}
      onPointerMove={(event) => {
        const at = shareAt(event);
        setPointing(event.pointerType === 'mouse' ? at : null);
        if (dragging) onScrub(at);
      }}
      onPointerUp={() => setDragging(false)}
      onPointerCancel={() => setDragging(false)}
      onPointerLeave={() => setPointing(null)}
      onKeyDown={(event) => {
        const by: Record<string, number> = {
          ArrowUp: -STEP,
          ArrowDown: STEP,
          PageUp: -PAGE,
          PageDown: PAGE,
          Home: -1,
          End: 1,
        };
        const step = by[event.key];
        if (step === undefined) return;
        event.preventDefault();
        onScrub(clamp(progress + step));
      }}
    >
      <div ref={rail} data-rail="" className="absolute inset-y-0 end-0 w-full rounded-[10px]">
        {marks.map((mark) => (
          <span
            key={mark.label}
            aria-hidden="true"
            className="absolute end-2 size-1 -translate-y-1/2 rounded-[999px] [corner-shape:round] bg-[color-mix(in_oklab,var(--color-muted)_45%,transparent)]"
            style={{ top: `${mark.at * 100}%` }}
          />
        ))}
        {yearsOf(marks).map((mark) => (
          <span
            key={mark.year}
            aria-hidden="true"
            className="absolute end-4 -translate-y-1/2 text-[11px] leading-none font-semibold text-muted tabular-nums"
            style={{ top: `${mark.at * 100}%` }}
          >
            {mark.year}
          </span>
        ))}
        <span
          aria-hidden="true"
          className="absolute end-1 h-8 w-[5px] -translate-y-1/2 rounded-[999px] [corner-shape:round] bg-accent opacity-0 [transition:opacity_0.15s_ease] group-hover/scrub:opacity-100 group-focus-visible/scrub:opacity-100 group-data-active/scrub:opacity-100"
          style={{ top: `${progress * 100}%` }}
        />
        {shown === null ? null : (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute end-16 -translate-y-1/2 rounded-[calc(14px*var(--round))] bg-text px-2.5 py-1.5 text-[12px] leading-none font-medium whitespace-nowrap text-surface [box-shadow:var(--tooltip-shadow)]"
            style={{ top: `${shown * 100}%` }}
          >
            {markAt(marks, shown)?.label}
          </span>
        )}
      </div>
    </div>
  );
};
TimelineScrubber.displayName = 'TimelineScrubber';

export { TimelineScrubber };
