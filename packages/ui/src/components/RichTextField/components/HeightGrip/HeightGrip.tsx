import { useRef } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { cn } from '@ValenceUI/cn';
import type { HeightGripProps } from './HeightGrip.types';

const STEP = 16;

/**
 * The grip in a box's bottom corner that makes it taller or shorter: two short strokes, brighter
 * when pointed at or held, dragged up or down, or moved a step at a time with the up and down
 * arrows once it has focus. Home and End take it to its shortest and tallest.
 *
 * @param label - What it sizes, read out.
 * @param height - How tall it has been made, if it has been.
 * @param measure - How tall the box stands now, read when the grip is taken hold of or stepped.
 * @param min - The shortest it may be.
 * @param max - The tallest it may be.
 * @param onHeightChange - Told the height it is dragged or stepped to.
 * @param disabled - Whether it is shut for now.
 */
const HeightGrip = ({
  label,
  height,
  measure,
  min,
  max,
  onHeightChange,
  disabled = false,
}: HeightGripProps) => {
  const hold = useRef<{ from: number; height: number } | null>(null);
  const fit = (next: number) => Math.round(Math.min(max, Math.max(min, next)));

  const takeHold = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    hold.current = { from: event.clientY, height: measure() };
  };

  const pull = (event: PointerEvent<HTMLDivElement>) => {
    if (hold.current !== null) {
      onHeightChange(fit(hold.current.height + event.clientY - hold.current.from));
    }
  };

  const letGo = () => {
    hold.current = null;
  };

  const press = (event: KeyboardEvent<HTMLDivElement>) => {
    const now = measure();
    const next =
      event.key === 'ArrowDown'
        ? now + STEP
        : event.key === 'ArrowUp'
          ? now - STEP
          : event.key === 'Home'
            ? min
            : event.key === 'End'
              ? max
              : null;

    if (next !== null) {
      event.preventDefault();
      onHeightChange(fit(next));
    }
  };

  return (
    <div
      role="separator"
      aria-orientation="horizontal"
      aria-label={label}
      {...(height === null ? {} : { 'aria-valuenow': height })}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={disabled ? -1 : 0}
      hidden={disabled}
      onPointerDown={takeHold}
      onPointerMove={pull}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onKeyDown={press}
      className={cn(
        'group absolute end-0 bottom-0 z-10 flex size-5 cursor-ns-resize touch-none items-end justify-end rounded-ee-md p-1 outline-none select-none',
        'text-[var(--surface-divider)] hover:text-text-muted active:text-text focus-visible:text-text focus-visible:focus-ring-inset',
        'transition-colors duration-[var(--duration-instant)] ease-[var(--ease-out)] motion-reduce:transition-none',
      )}
    >
      <span aria-hidden className="relative block size-2.5">
        <span className="absolute start-[-0.85px] top-[4.75px] h-[1.5px] w-[12.7px] -rotate-45 rounded-full bg-current rtl:rotate-45" />
        <span className="absolute start-[5.17px] top-[7.25px] h-[1.5px] w-[5.66px] -rotate-45 rounded-full bg-current rtl:rotate-45" />
      </span>
    </div>
  );
};

HeightGrip.displayName = 'HeightGrip';

export { HeightGrip };
