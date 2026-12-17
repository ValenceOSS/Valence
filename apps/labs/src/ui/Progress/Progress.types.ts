import type { ReactNode } from 'react';

type ProgressTone = 'primary' | 'quiet' | 'success' | 'warning' | 'error' | 'info' | 'pending';

type ProgressShape = 'bar' | 'wave';

type ProgressProps = {
  shape?: ProgressShape;
  label: string;
  value: number | null;
  max?: number;
  tone?: ProgressTone;
  thin?: boolean;
  full?: boolean;
  showLabel?: boolean;
  showValue?: boolean;
  detail?: ReactNode;
  className?: string;
};

export type { ProgressProps, ProgressShape, ProgressTone };
