import type { ReactNode } from 'react';
import '@ValenceLabs/graphs/components/Chart/chart.css';

/** One reading in a chart's tip: what it is, marked in its line's colour, and its value at the end. */
const ChartTipRow = ({
  label,
  colour,
  children,
}: {
  label: ReactNode;
  colour?: string | undefined;
  children: ReactNode;
}) => (
  <div className="v-tip-row">
    <span className="v-tip-key">
      {colour === undefined ? null : <span className="v-tip-dot" style={{ background: colour }} />}
      {label}
    </span>
    <span className="v-tip-value">{children}</span>
  </div>
);
ChartTipRow.displayName = 'ChartTipRow';

/** The heading of a chart's tip, saying when the readings under the pointer were taken. */
const ChartTipHeading = ({ children }: { children: ReactNode }) => (
  <div className="v-tip-heading">{children}</div>
);
ChartTipHeading.displayName = 'ChartTipHeading';

/** A small line at the foot of a chart's tip, for what a reading is drawn against. */
const ChartTipNote = ({ children }: { children: ReactNode }) => (
  <div className="v-tip-note">{children}</div>
);
ChartTipNote.displayName = 'ChartTipNote';

export { ChartTipHeading, ChartTipNote, ChartTipRow };
