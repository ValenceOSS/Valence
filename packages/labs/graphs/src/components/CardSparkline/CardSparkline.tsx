import { Sparkline } from "@ValenceLabs/graphs/components/Sparkline/Sparkline";
import type { CardSparklineProps } from "@ValenceLabs/graphs/components/CardSparkline/CardSparkline.types";
import { cn } from "@ValenceLabs/core/functions/cn";

/** A small line of how a reading has moved lately, filled softly beneath, for a stat on a card; a Sparkline sized for one. */
const CardSparkline = ({
  label,
  points,
  max,
  tone = "accent",
  size = "sm",
  className,
}: CardSparklineProps) => (
  <Sparkline
    label={label}
    points={points}
    max={max}
    tone={tone}
    className={cn(
      size === "lg"
        ? "m-0 block h-[150px] w-full max-w-none min-w-16 flex-none overflow-visible"
        : "ms-auto block h-[28px] max-w-[200px] min-w-16 flex-[1_1_0] overflow-visible",
      className,
    )}
  />
);
CardSparkline.displayName = "CardSparkline";

export { CardSparkline };
