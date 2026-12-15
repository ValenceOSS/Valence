import type { ShareRow } from '@ValenceMetrics/stats/MetricsStats';

type ShareCardProps = {
  title: string;
  rows: readonly ShareRow[];
  isExclusive?: boolean;
  note?: string;
};

export type { ShareCardProps };
