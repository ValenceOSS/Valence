import type { ReactNode } from 'react';
import '@ValenceLabs/graphs/components/Chart/chart.css';

/** The heading of a chart's tip, saying when the readings under the pointer were taken. */
const ChartTipHeading = ({ children }: { children: ReactNode }) => (
  <div className="v-tip-heading">{children}</div>
);
ChartTipHeading.displayName = 'ChartTipHeading';

export { ChartTipHeading };
