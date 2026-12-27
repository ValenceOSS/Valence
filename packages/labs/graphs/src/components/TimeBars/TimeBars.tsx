import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { TooltipAt } from '@ValenceLabs/core/components/TooltipAt/TooltipAt';
import { cn } from '@ValenceLabs/core/functions/cn';
import { ChartTipHeading } from '@ValenceLabs/graphs/components/ChartTipHeading/ChartTipHeading';
import { ChartTipRow } from '@ValenceLabs/graphs/components/ChartTipRow/ChartTipRow';
import type { TimeBarsProps } from '@ValenceLabs/graphs/components/TimeBars/TimeBars.types';

const TICKS = 5;

const FEW_BARS = 31;

/**
 * Which bar a pointer is over, and how far across the chart that bar's middle sits.
 *
 * @param event - The pointer event, from anywhere over the chart.
 * @param count - How many bars there are.
 * @returns The bar's place and the middle's distance from the chart's start, in pixels.
 */
const barUnder = (event: PointerEvent<HTMLElement>, count: number) => {
  const box = event.currentTarget.getBoundingClientRect();
  const index = Math.min(
    count - 1,
    Math.max(0, Math.floor(((event.clientX - box.left) / Math.max(1, box.width)) * count)),
  );

  return { index, x: ((index + 0.5) / count) * box.width };
};

/** Stacked bars over time, one scale set by the tallest; resting on a bar says what it holds, and pressing or dragging across bars picks that stretch of time. */
const TimeBars = ({
  bars,
  series,
  bucketMs,
  label,
  empty,
  pickHint,
  compact = false,
  legend = true,
  formatTick,
  everyTick = false,
  formatSpan,
  onPickRange,
  className,
}: TimeBarsProps) => {
  const box = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState<{ index: number; x: number } | null>(null);
  const [dragFrom, setDragFrom] = useState<number | null>(null);

  const totals = bars.map((bar) =>
    series.reduce((sum, one) => sum + (bar.values[one.key] ?? 0), 0),
  );
  const tallest = Math.max(1, ...totals);
  const isPicking = onPickRange !== undefined && !compact;
  const shown = over === null ? undefined : bars[over.index];
  const span =
    dragFrom === null || over === null ? null : [dragFrom, over.index].sort((a, b) => a - b);
  const ticks = [
    ...new Set(
      Array.from({ length: Math.min(TICKS, bars.length) }, (_, tick) =>
        Math.round((tick / Math.max(1, Math.min(TICKS, bars.length) - 1)) * (bars.length - 1)),
      ),
    ),
  ];
  const first = bars[0];
  const last = bars[bars.length - 1];

  if (first === undefined || last === undefined) {
    return (
      <div className={cn('flex h-24 items-center justify-center', className)}>
        <p className="text-xs text-muted">{empty}</p>
      </div>
    );
  }

  const finish = (event: PointerEvent<HTMLElement>) => {
    if (dragFrom === null || onPickRange === undefined) {
      return;
    }

    const [from, until] = [dragFrom, barUnder(event, bars.length).index].sort((a, b) => a - b);
    const start = bars[from ?? 0];
    const end = bars[until ?? 0];

    setDragFrom(null);

    if (start !== undefined && end !== undefined) {
      onPickRange(start.atMs, end.atMs + bucketMs);
    }
  };

  return (
    <figure className={cn('m-0 flex flex-col gap-2', className)}>
      <div
        ref={box}
        role="img"
        aria-label={label}
        className={cn(
          'relative flex w-full items-end',
          bars.length <= FEW_BARS ? 'gap-1.5' : 'gap-px',
          compact ? 'h-12' : 'h-32 sm:h-40',
          isPicking && 'cursor-crosshair touch-pan-y select-none',
        )}
        onPointerMove={(event) => {
          setOver(barUnder(event, bars.length));
        }}
        onPointerLeave={() => {
          setOver(null);
          setDragFrom(null);
        }}
        onPointerDown={(event) => {
          if (isPicking) {
            setDragFrom(barUnder(event, bars.length).index);
          }
        }}
        onPointerUp={finish}
      >
        {bars.map((bar, at) => {
          const total = totals[at] ?? 0;
          const isSelected = span !== null && at >= (span[0] ?? 0) && at <= (span[1] ?? 0);

          return (
            <span
              key={bar.atMs}
              data-selected={isSelected ? 'true' : undefined}
              className={cn(
                'flex h-full min-w-px flex-1 flex-col-reverse rounded-[1px]',
                isSelected && 'bg-wash-hover',
                over?.index === at && !isSelected && 'bg-wash',
              )}
            >
              {series.map((one) => {
                const amount = bar.values[one.key] ?? 0;

                return amount === 0 ? null : (
                  <span
                    key={one.key}
                    data-series={one.key}
                    className={cn(
                      'block min-h-px w-full',
                      bars.length <= FEW_BARS ? 'last:rounded-t-[3px]' : '',
                    )}
                    style={{
                      height: `${((amount / tallest) * 100).toFixed(2)}%`,
                      background: one.colour,
                    }}
                  />
                );
              })}
              {total === 0 ? <span aria-hidden className="block h-px w-full bg-line" /> : null}
            </span>
          );
        })}
      </div>

      <TooltipAt
        at={over === null || shown === undefined ? null : { within: box, x: over.x, y: 8 }}
        look="panel"
        side="inline-end"
        offset={12}
      >
        {shown === undefined ? null : (
          <>
            <ChartTipHeading>
              {(formatSpan ?? ((from) => formatTick(from)))(shown.atMs, shown.atMs + bucketMs)}
            </ChartTipHeading>
            {series.map((one) => (
              <ChartTipRow key={one.key} label={one.label} colour={one.colour}>
                {(shown.values[one.key] ?? 0).toLocaleString()}
              </ChartTipRow>
            ))}
          </>
        )}
      </TooltipAt>

      {compact ? null : (
        <>
          {everyTick ? (
            <div
              aria-hidden
              data-slot="every-tick"
              className={cn(
                'flex h-4 w-full text-[0.6875rem] tabular-nums text-muted',
                bars.length <= FEW_BARS ? 'gap-1.5' : 'gap-px',
              )}
            >
              {bars.map((bar) => (
                <span key={bar.atMs} className="min-w-0 flex-1 truncate text-center">
                  {formatTick(bar.atMs)}
                </span>
              ))}
            </div>
          ) : (
            <div aria-hidden className="relative h-4 text-[0.6875rem] tabular-nums text-muted">
              {ticks.map((at, place) => {
                const bar = bars[at];

                return bar === undefined ? null : (
                  <span
                    key={at}
                    className={cn(
                      'absolute top-0 whitespace-nowrap',
                      place > 0 && place < ticks.length - 1 && '-translate-x-1/2',
                      place % 2 === 1 && place < ticks.length - 1 && 'max-sm:hidden',
                    )}
                    style={
                      place === 0
                        ? { left: 0 }
                        : place === ticks.length - 1
                          ? { right: 0 }
                          : { left: `${(((at + 0.5) / bars.length) * 100).toFixed(2)}%` }
                    }
                  >
                    {formatTick(bar.atMs)}
                  </span>
                );
              })}
            </div>
          )}

          <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
            {legend
              ? series.map((one) => (
                  <span key={one.key} className="flex items-center gap-1.5">
                    <span
                      aria-hidden
                      className="size-2 rounded-[50%]"
                      style={{ background: one.colour }}
                    />
                    {one.label}
                  </span>
                ))
              : null}
            {isPicking && pickHint !== undefined ? (
              <span className="ms-auto">{pickHint}</span>
            ) : null}
          </figcaption>
        </>
      )}
    </figure>
  );
};

TimeBars.displayName = 'TimeBars';

export { TimeBars };
