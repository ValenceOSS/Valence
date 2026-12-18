import type { ChartTone } from '@ValenceLabs/graphs/components/Chart/Chart.types';

type CardSparklineProps = {
  label: string;
  points: readonly number[];
  max?: number | undefined;
  tone?: ChartTone | undefined;
  size?: 'sm' | 'lg' | undefined;
  className?: string | undefined;
};

export type { CardSparklineProps };
