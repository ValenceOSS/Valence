import type { ReactNode } from 'react';
import '@ValenceLabs/graphs/components/Chart/chart.css';

/** A small line at the foot of a chart's tip, for what a reading is drawn against. */
const ChartTipNote = ({ children }: { children: ReactNode }) => (
  <div className="v-tip-note">{children}</div>
);
ChartTipNote.displayName = 'ChartTipNote';

export { ChartTipNote };
