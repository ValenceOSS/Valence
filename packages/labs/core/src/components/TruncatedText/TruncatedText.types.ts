import type { TooltipSide } from "@ValenceLabs/core/components/Tooltip/Tooltip.types";

type TruncatedTextProps = {
  text: string;
  side?: TooltipSide | undefined;
  keepEnd?: number | undefined;
  className?: string | undefined;
};

export type { TruncatedTextProps };
