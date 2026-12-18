import type { ReactNode } from 'react';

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
  <div className="flex items-center justify-between gap-4 px-2 py-1">
    <span className="flex items-center gap-2 text-muted">
      {colour === undefined ? null : (
        <span className="size-2 rounded-[50%]" style={{ background: colour }} />
      )}
      {label}
    </span>
    <span className="tabular-nums [unicode-bidi:plaintext]">{children}</span>
  </div>
);
ChartTipRow.displayName = 'ChartTipRow';

export { ChartTipRow };
