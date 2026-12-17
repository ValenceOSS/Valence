import type { ChartFigure } from '@ValenceLabs/graphs/components/Chart/Chart.types';
import '@ValenceLabs/graphs/components/Chart/chart.css';

/** The few figures a chart is read by, in a row above it: each a small label over its value, spread across the chart's width. */
const ChartFigures = ({
  figures,
  className,
}: {
  figures: readonly ChartFigure[];
  className?: string | undefined;
}) => (
  <dl
    className={['v-figures', className].filter(Boolean).join(' ')}
    style={{ gridTemplateColumns: `repeat(${figures.length}, minmax(0, 1fr))` }}
  >
    {figures.map((figure, i) => (
      <div key={i} className="v-figure" data-align={figure.align ?? 'start'}>
        <dt>{figure.label}</dt>
        <dd>{figure.value}</dd>
      </div>
    ))}
  </dl>
);
ChartFigures.displayName = 'ChartFigures';

export { ChartFigures };
