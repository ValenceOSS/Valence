import type { ReactNode } from 'react';
import type { ChartTone } from '@ValenceLabs/graphs/components/Chart/Chart.types';

type Stat = {
  label: string;
  value: ReactNode;
  unit?: ReactNode;
  detail?: ReactNode;
  fraction?: number;
  trend?: readonly number[];
  trendMax?: number;
  tone?: ChartTone;
  secondTrend?: readonly number[];
  secondTone?: ChartTone;
  info?: ReactNode;
};

type StatStripProps = {
  stats: Stat[];
};

export type { Stat, StatStripProps };
