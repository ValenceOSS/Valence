import { CardSparkline } from "@ValenceLabs/graphs/components/CardSparkline/CardSparkline";
import type { CardStatProps } from "@ValenceLabs/graphs/components/CardStat/CardStat.types";
import { cn } from "@ValenceLabs/core/functions/cn";

/** One reading told big on a card, with a line under it and, when it has a history, a sparkline of how it has moved. */
const CardStat = ({
  value,
  detail,
  trend,
  trendLabel = "Recent readings",
  trendMax,
  tone = "accent",
  className,
}: CardStatProps) => (
  <div
    className={cn("flex min-h-11 flex-wrap items-end justify-between [gap:12px_16px]", className)}
  >
    <div className="grid max-w-full min-w-0 flex-none gap-1">
      <div className="v-card-stat-value flex items-center gap-2.5 font-sans text-[28px] [line-height:1] font-semibold tracking-[-0.01em] whitespace-nowrap text-text tabular-nums [&_svg]:size-[22px] [&_svg]:flex-none">
        {value}
      </div>
      {detail === undefined ? null : (
        <div className="truncate text-[13px] leading-[18px] text-muted">{detail}</div>
      )}
    </div>
    {trend === undefined ? null : (
      <CardSparkline label={trendLabel} points={trend} max={trendMax} tone={tone} />
    )}
  </div>
);
CardStat.displayName = "CardStat";

export { CardStat };
