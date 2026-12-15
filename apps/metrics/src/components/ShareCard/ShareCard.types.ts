import type { ShareRow } from '@ValenceMetrics/stats/MetricsStats';

type ShareCardProps = {
  title: string;
  rows: readonly ShareRow[];
  note?: string;
  emptyMessage?: string;
};

export type { ShareCardProps };
