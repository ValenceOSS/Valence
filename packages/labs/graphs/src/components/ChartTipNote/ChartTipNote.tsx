import type { ReactNode } from 'react';

/** A small line at the foot of a chart's tip, for what a reading is drawn against. */
const ChartTipNote = ({ children }: { children: ReactNode }) => (
  <div className="mt-0.5 [border-top:1px_solid_var(--color-border)] px-2 py-1.5 text-[11px] text-muted">
    {children}
  </div>
);
ChartTipNote.displayName = 'ChartTipNote';

export { ChartTipNote };
