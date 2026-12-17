import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { monotoneArea } from '@ValenceLabs/graphs/components/Chart/monotoneArea';
import type { ChosenSpan } from '@ValenceLabs/graphs/components/Chart/Chart.types';
import type { SpanPickerProps } from './SpanPicker.types';
import '@ValenceLabs/graphs/components/Chart/chart.css';

const TICKS = 6;
const WIDE = 1000;
const TALL = 100;

type Hold = { part: 'move' | 'start' | 'end'; x: number; from: ChosenSpan; width: number };

/** Picks which stretch of a long series a chart shows: the whole series drawn faintly in a strip, with a window over it that's dragged along, stretched by either edge, or nudged with the arrow keys, and the times spread beneath. */
const SpanPicker = ({
  label,
  values,
  ceiling,
  span,
  onSpanChange,
  tickOf,
  leastSpan = 2,
  className,
}: SpanPickerProps) => {
  const strip = useRef<HTMLDivElement>(null);
  const hold = useRef<Hold | null>(null);
  const last = Math.max(values.length - 1, 1);
  const length = span.end - span.start;
  const rtl = () => strip.current !== null && getComputedStyle(strip.current).direction === 'rtl';

  const change = (next: ChosenSpan) => {
    if (next.start !== span.start || next.end !== span.end) onSpanChange(next);
  };

  const begin = (part: Hold['part']) => (event: PointerEvent<HTMLElement>) => {
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    hold.current = {
      part,
      x: event.clientX,
      from: span,
      width: strip.current?.getBoundingClientRect().width ?? 1,
    };
  };

  const follow = (event: PointerEvent<HTMLElement>) => {
    const held = hold.current;
    if (held === null) return;
    const moved = Math.round(((event.clientX - held.x) / Math.max(held.width, 1)) * last);
    const { start, end } = held.from;
    if (held.part === 'move') {
      const shift = Math.min(Math.max(moved, -start), last - end);
      change({ start: start + shift, end: end + shift });
    } else if (held.part === 'start')
      change({ start: Math.min(Math.max(start + moved, 0), end - leastSpan), end });
    else change({ start, end: Math.max(Math.min(end + moved, last), start + leastSpan) });
  };

  const letGo = () => {
    hold.current = null;
  };

  const bringTo = (event: PointerEvent<HTMLDivElement>) => {
    const box = strip.current?.getBoundingClientRect();
    if (box === undefined) return;
    const at = Math.round(((event.clientX - box.left) / Math.max(box.width, 1)) * last);
    const start = Math.min(Math.max(at - Math.round(length / 2), 0), last - length);
    change({ start, end: start + length });
  };

  const nudge = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = Math.max(1, Math.round(length / 10));
    const sign = rtl() ? -1 : 1;
    const by =
      event.key === 'ArrowLeft'
        ? -step * sign
        : event.key === 'ArrowRight'
          ? step * sign
          : event.key === 'Home'
            ? -span.start
            : event.key === 'End'
              ? last - span.end
              : 0;
    if (by === 0) return;
    event.preventDefault();
    const shift = Math.min(Math.max(by, -span.start), last - span.end);
    change({ start: span.start + shift, end: span.end + shift });
  };

  const ticks = Array.from({ length: TICKS }, (_, at) => Math.round((at / (TICKS - 1)) * last));
  const shape = monotoneArea(
    values.map((v, i) => ({
      x: (i / last) * WIDE,
      y: TALL - (Math.min(v, ceiling) / Math.max(ceiling, 1)) * (TALL - 4),
    })),
    TALL,
  );

  return (
    <div className={['v-span', className].filter(Boolean).join(' ')}>
      <div ref={strip} className="v-span-strip" dir="ltr" onPointerDown={bringTo}>
        <svg
          className="v-span-shape"
          viewBox={`0 0 ${WIDE} ${TALL}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d={shape} />
        </svg>
        <div
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={last}
          aria-valuenow={span.start}
          aria-valuetext={
            tickOf === undefined ? undefined : `${tickOf(span.start)} to ${tickOf(span.end)}`
          }
          className="v-span-window"
          style={{ left: `${(span.start / last) * 100}%`, width: `${(length / last) * 100}%` }}
          onPointerDown={begin('move')}
          onPointerMove={follow}
          onPointerUp={letGo}
          onPointerCancel={letGo}
          onKeyDown={nudge}
        >
          <span
            aria-hidden="true"
            className="v-span-handle"
            data-edge="start"
            onPointerDown={begin('start')}
            onPointerMove={follow}
            onPointerUp={letGo}
            onPointerCancel={letGo}
          />
          <span
            aria-hidden="true"
            className="v-span-handle"
            data-edge="end"
            onPointerDown={begin('end')}
            onPointerMove={follow}
            onPointerUp={letGo}
            onPointerCancel={letGo}
          />
        </div>
      </div>
      {tickOf === undefined ? null : (
        <div className="v-span-ticks" dir="ltr" aria-hidden="true">
          {ticks.map((at) => (
            <span key={at}>{tickOf(at)}</span>
          ))}
        </div>
      )}
    </div>
  );
};
SpanPicker.displayName = 'SpanPicker';

export { SpanPicker };
