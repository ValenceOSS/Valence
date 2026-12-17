import type { ChartPoint } from './Chart.types';

/** The reading under the pointer in a chart: its value big with its label beneath, floating over the point. */
const ChartTip = ({ point, x, y, format }: { point: ChartPoint; x: number; y: number; format: (value: number) => string }) => (
  <div className="v-chart-tip" style={{ left: x, top: y }} aria-hidden="true">
    <b>{format(point.value)}</b>
    <span>{point.label}</span>
  </div>
);
ChartTip.displayName = 'ChartTip';

export { ChartTip };
