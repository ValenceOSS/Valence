import type { ReactNode } from 'react';

type ProgressTone = 'primary' | 'quiet' | 'success' | 'warning' | 'error' | 'info' | 'pending';

type ProgressShape = 'bar' | 'wave';

type ProgressProps = {
  shape?: ProgressShape | undefined;
  label: string;
  value: number | null;
  max?: number | undefined;
  tone?: ProgressTone | undefined;
  thin?: boolean | undefined;
  full?: boolean | undefined;
  showLabel?: boolean | undefined;
  showValue?: boolean | undefined;
  detail?: ReactNode | undefined;
  className?: string | undefined;
};

export type { ProgressProps, ProgressShape, ProgressTone };
