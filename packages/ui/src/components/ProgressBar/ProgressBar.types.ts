import type { ReactNode } from 'react';

type ProgressTone = 'primary' | 'quiet' | 'success' | 'warning' | 'danger';

type ProgressBarProps = {
  label: string;
  value: number | null;
  max?: number;
  children?: ReactNode;
  readout?: ReactNode;
  isFull?: boolean;
  isThin?: boolean;
  tone?: ProgressTone;
  className?: string;
};

export type { ProgressBarProps, ProgressTone };
