import type { ReactNode } from "react";
import type { TrendLine } from "@ValenceLabs/graphs/components/Chart/Chart.types";

type TrendChartProps = {
  label: string;
  values: readonly (number | null)[];
  lines?: readonly TrendLine[] | undefined;
  ceiling: number;
  colour?: string | undefined;
  gridLines?: readonly number[] | undefined;
  tickOf?: ((value: number) => string) | undefined;
  tipOf?: ((index: number) => ReactNode) | undefined;
  height?: number | "fill" | undefined;
  empty?: ReactNode | undefined;
  className?: string | undefined;
};

export type { TrendChartProps };
