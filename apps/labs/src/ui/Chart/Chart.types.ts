import type { ReactNode } from 'react';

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

type TrendLine = { values: readonly (number | null)[]; colour: string; name?: string };

type TrendChartProps = {
  label: string;
  values: readonly (number | null)[];
  lines?: readonly TrendLine[];
  ceiling: number;
  colour?: string;
  gridLines?: readonly number[];
  tickOf?: (value: number) => string;
  tipOf?: (index: number) => ReactNode;
  height?: number;
  empty?: ReactNode;
  className?: string;
};

type ChosenSpan = { start: number; end: number };

type SpanPickerProps = {
  label: string;
  values: readonly number[];
  ceiling: number;
  span: ChosenSpan;
  onSpanChange: (span: ChosenSpan) => void;
  tickOf?: (index: number) => string;
  leastSpan?: number;
  className?: string;
};

type ChartFigure = { label: ReactNode; value: ReactNode; align?: 'start' | 'center' | 'end' };

export type { ChartFigure, ChartPoint, ChartProps, ChartTone, ChosenSpan, SparklineProps, SpanPickerProps, TrendChartProps, TrendLine };
