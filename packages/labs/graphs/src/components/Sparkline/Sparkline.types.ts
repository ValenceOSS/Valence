import type { ChartTone } from '@ValenceLabs/graphs/components/Chart/Chart.types';

type SparklineProps = {
  label: string;
  points: readonly number[];
  max?: number | undefined;
  tone?: ChartTone | undefined;
  className?: string | undefined;
};

export type { SparklineProps };
