import type { ReactNode } from 'react';

/** The heading of a chart's tip, saying when the readings under the pointer were taken. */
const ChartTipHeading = ({ children }: { children: ReactNode }) => (
  <div className="px-2 pt-1.5 pb-1 text-[11px] font-semibold tracking-[0.06em] text-muted uppercase">
    {children}
  </div>
);
ChartTipHeading.displayName = 'ChartTipHeading';

export { ChartTipHeading };
