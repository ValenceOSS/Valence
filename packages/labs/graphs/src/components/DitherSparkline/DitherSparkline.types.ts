import type { ChartTone } from "@ValenceLabs/graphs/components/Chart/Chart.types";

type DitherSparklineProps = {
  label: string;
  points: readonly number[];
  max?: number | undefined;
  tone?: ChartTone | undefined;
  secondPoints?: readonly number[] | undefined;
  secondTone?: ChartTone | undefined;
  className?: string | undefined;
};

export type { DitherSparklineProps };
