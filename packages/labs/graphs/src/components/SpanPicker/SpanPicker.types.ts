import type { ChosenSpan } from '@ValenceLabs/graphs/components/Chart/Chart.types';

type SpanPickerProps = {
  label: string;
  values: readonly number[];
  ceiling: number;
  span: ChosenSpan;
  onSpanChange: (span: ChosenSpan) => void;
  tickOf?: ((index: number) => string) | undefined;
  leastSpan?: number | undefined;
  className?: string | undefined;
};

export type { SpanPickerProps };
