type ChartTone = 'accent' | 'success' | 'info' | 'warning' | 'attention' | 'error' | 'quiet';

type ChartPoint = { label: string; value: number };

type SparklineProps = { label: string; points: readonly number[]; max?: number; tone?: ChartTone; className?: string };

type ChartProps = {
  label: string;
  data: readonly ChartPoint[];
  format?: (value: number) => string;
  tone?: ChartTone;
  height?: number;
  max?: number;
  ticks?: number;
  className?: string;
};

export type { ChartPoint, ChartProps, ChartTone, SparklineProps };
