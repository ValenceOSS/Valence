import type { ReactNode } from 'react';
import type { ChartTone } from '@ValenceLabs/graphs/components/Chart/Chart.types';

type CardStatProps = {
  value: ReactNode;
  detail?: ReactNode | undefined;
  trend?: readonly number[] | undefined;
  trendLabel?: string | undefined;
  trendMax?: number | undefined;
  tone?: ChartTone | undefined;
  className?: string | undefined;
};

export type { CardStatProps };
