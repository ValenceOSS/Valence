import type { MetricFigureProps } from "@ValenceMetrics/components/MetricFigure/MetricFigure.types";

/**
 * One headline figure, drawn on a plain rounded surface with no frame: what it is, the number
 * large, and a line qualifying it.
 *
 * @param label - What the figure is.
 * @param value - The figure, formatted for reading.
 * @param detail - A line qualifying it.
 */
const MetricFigure = ({ label, value, detail }: MetricFigureProps) => (
  <div className="flex flex-col gap-3 rounded-xl bg-[var(--home-card)] p-5 max-sm:p-4">
    <h3 className="text-[0.8125rem] font-medium text-text-muted">{label}</h3>
    <p className="text-3xl max-[22.5rem]:text-2xl font-semibold tabular-nums leading-none tracking-[-0.03em] text-text">
      {value}
    </p>
    <p className="text-xs text-text-muted">{detail}</p>
  </div>
);

MetricFigure.displayName = "MetricFigure";

export { MetricFigure };
