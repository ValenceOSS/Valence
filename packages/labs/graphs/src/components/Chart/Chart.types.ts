import type { ReactNode } from 'react';

type ChartTone = 'accent' | 'success' | 'info' | 'warning' | 'attention' | 'error' | 'quiet';

type ChartPoint = { label: string; value: number };

type ChartProps = {
  label: string;
  data: readonly ChartPoint[];
  format?: ((value: number) => string) | undefined;
  tone?: ChartTone | undefined;
  height?: number | undefined;
  max?: number | undefined;
  ticks?: number | undefined;
  className?: string | undefined;
};

type TrendLine = { values: readonly (number | null)[]; colour: string; name?: string | undefined };

type ChosenSpan = { start: number; end: number };

type ChartFigure = {
  label: ReactNode;
  value: ReactNode;
  align?: 'start' | 'center' | 'end' | undefined;
};

type Point = { x: number; y: number };

export type { ChartFigure, ChartPoint, ChartProps, ChartTone, ChosenSpan, Point, TrendLine };
