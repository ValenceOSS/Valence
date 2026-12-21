import type { ChartFigure } from '@ValenceLabs/graphs/components/Chart/Chart.types';
import { cn } from '@ValenceLabs/core/functions/cn';

/** The few figures a chart is read by, in a row above it: each a small label over its value, spread across the chart's width. */
const ChartFigures = ({
  figures,
  className,
}: {
  figures: readonly ChartFigure[];
  className?: string | undefined;
}) => (
  <dl
    className={cn(
      'm-0 grid gap-x-6 gap-y-3 [@media(max-width:760px)]:grid-cols-[repeat(2,minmax(0,1fr))]!',
      className,
    )}
    style={{ gridTemplateColumns: `repeat(${figures.length}, minmax(0, 1fr))` }}
  >
    {figures.map((figure, i) => (
      <div
        key={i}
        className={cn(
          'flex min-w-0 flex-col gap-0.5 [@media(max-width:760px)]:items-start [@media(max-width:760px)]:text-start',
          figure.align === 'center' && 'items-center text-center',
          figure.align === 'end' && 'items-end text-end',
        )}
        data-align={figure.align ?? 'start'}
      >
        <dt className="text-[14px] text-muted">{figure.label}</dt>
        <dd className="m-0 text-[24px] font-semibold tracking-[-0.02em] text-text tabular-nums">
          {figure.value}
        </dd>
      </div>
    ))}
  </dl>
);
ChartFigures.displayName = 'ChartFigures';

export { ChartFigures };
