import { useId, useMemo } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, YAxis } from 'recharts';
import { cn } from '@ValenceUI/cn';
import type { TrendChartProps, TrendLine } from './TrendChart.types';
import { say } from '@ValenceI18n/say';

const MORPH_MS = 450;

/**
 * Turns a list of readings into the row-per-reading shape the charting library expects, since it
 * takes objects rather than numbers.
 *
 * @param lines - Further readings drawn over the same span, each as a solid line fading to nothing beneath in its own colour.
 * @param values - The readings, oldest first.
 * @returns One row per reading.
 */
const toRows = (
  values: (number | null)[],
  lines: readonly TrendLine[],
): Record<string, number | null>[] =>
  values.map((value, at) => ({
    at,
    value,
    ...Object.fromEntries(
      lines.map((line, which) => [`line${which.toString()}`, line.values[at] ?? null]),
    ),
  }));

/**
 * Draws one reading over time as a filled line, for figures that only mean something in motion —
 * throughput, sessions, cache size. The ceiling is given rather than taken from the data, so a
 * chart does not rescale itself every time a reading arrives and make a flat line look dramatic.
 *
 * @param values - The readings, oldest first; one not taken is left as a gap.
 * @param ceiling - The top of the scale.
 * @param colour - The main line's colour, the accent unless given another.
 * @param label - What is being measured, read out to anybody who cannot see the chart.
 * @param caption - A line beneath it, such as the period covered.
 * @param tipOf - What to say about the reading under the pointer, by its place in the list. Without
 *   it the tip says only the reading itself.
 * @param gridLines - Readings to draw a faint line across the chart at, such as each quarter of a
 *   percentage, so a height can be read against something.
 * @param tickOf - How to write a grid line's reading at the chart's edge.
 * @param fills - Whether it grows to fill the height it is given rather than standing a set height.
 * @param isTall - Whether to draw it tall, for a chart that is the point of its card.
 * @param isCompact - Whether to draw it as a small line filling the height it is given, with no
 *   scale and no tip, for a figure that only wants its recent shape beside it.
 * @param isAnimated - Whether new readings move the lines to where they now stand rather than
 *   redrawing them, for a change somebody asked for, such as a longer range; left off while the
 *   readings tick in or are being dragged through, where moving would only lag.
 * @param className - Extra classes for the caller's own layout.
 */
const TrendChart = ({
  values,
  lines = [],
  ceiling,
  colour = 'var(--color-accent)',
  label,
  caption,
  tipOf,
  gridLines,
  tickOf,
  isTall = false,
  isCompact = false,
  fills = false,
  isAnimated = false,
  className,
}: TrendChartProps) => {
  const fillId = useId();
  const rows = useMemo(() => toRows(values, lines), [values, lines]);

  if (values.length === 0) {
    return (
      <div className={cn('flex h-20 items-center', className)}>
        <p className="font-body text-xs text-text-muted">
          {say('ui.trendChart.nothingMeasuredYet')}
        </p>
      </div>
    );
  }

  return (
    <figure
      className={cn('flex flex-col gap-1.5', fills && 'flex-1', isCompact && 'h-full', className)}
    >
      <div
        role="img"
        aria-label={label}
        className={cn(
          'w-full',
          isCompact ? 'h-full' : fills ? 'min-h-44 flex-1' : isTall ? 'h-44' : 'h-24',
        )}
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={rows}
            margin={{ top: isCompact ? 2 : 6, right: 0, bottom: isCompact ? 2 : 0, left: 0 }}
          >
            <defs>
              <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={colour} stopOpacity={0.4} />
                <stop offset="100%" stopColor={colour} stopOpacity={0} />
              </linearGradient>
              {lines.map((line, which) => (
                <linearGradient
                  key={which}
                  id={`${fillId}-${which.toString()}`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor={line.colour} stopOpacity={0.22} />
                  <stop offset="100%" stopColor={line.colour} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>

            {gridLines === undefined ? null : (
              <CartesianGrid
                horizontal
                vertical={false}
                horizontalValues={[...gridLines]}
                stroke="var(--surface-line)"
                strokeDasharray="3 4"
              />
            )}

            <YAxis
              hide={gridLines === undefined}
              orientation="right"
              domain={[0, Math.max(ceiling, 1)]}
              {...(gridLines === undefined ? {} : { ticks: [...gridLines] })}
              {...(tickOf === undefined ? {} : { tickFormatter: tickOf })}
              axisLine={false}
              tickLine={false}
              width={36}
              tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
            />

            {isCompact ? null : (
              <Tooltip
                wrapperStyle={{ zIndex: 30 }}
                cursor={{ stroke: 'var(--surface-divider)', strokeWidth: 1 }}
                {...(tipOf === undefined
                  ? {}
                  : {
                      content: ({ active, activeIndex }) =>
                        active === true &&
                        activeIndex !== undefined &&
                        activeIndex !== null &&
                        Number.isFinite(Number(activeIndex)) ? (
                          <div className="valence-menu flex min-w-48 flex-col rounded-lg p-1 text-[0.8125rem] font-medium text-text">
                            {tipOf(Number(activeIndex))}
                          </div>
                        ) : null,
                    })}
                contentStyle={{
                  background: 'var(--color-text)',
                  border: 'none',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--color-surface)',
                  fontSize: '0.75rem',
                  fontWeight: 500,
                  padding: '0.25rem 0.5rem',
                }}
                itemStyle={{ color: 'var(--color-surface)' }}
                labelFormatter={() => ''}
                formatter={(value) => [typeof value === 'number' ? Math.round(value) : '', '']}
                separator=""
              />
            )}

            <Area
              type="monotone"
              dataKey="value"
              stroke={colour}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill={`url(#${fillId})`}
              isAnimationActive={isAnimated}
              animationDuration={MORPH_MS}
              animationEasing="ease-out"
              dot={false}
              activeDot={{ r: 3, strokeWidth: 0, fill: colour }}
            />

            {lines.map((line, which) => (
              <Area
                key={which}
                type="monotone"
                dataKey={`line${which.toString()}`}
                stroke={line.colour}
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill={`url(#${fillId}-${which.toString()})`}
                isAnimationActive={isAnimated}
                animationDuration={MORPH_MS}
                animationEasing="ease-out"
                dot={false}
                activeDot={{ r: 3, strokeWidth: 0, fill: line.colour }}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {caption === undefined ? null : (
        <figcaption className="font-body text-xs text-text-muted">{caption}</figcaption>
      )}
    </figure>
  );
};

TrendChart.displayName = 'TrendChart';

export { TrendChart };
