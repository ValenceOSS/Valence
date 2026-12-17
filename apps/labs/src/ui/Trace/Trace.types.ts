import type { ReactNode } from 'react';
import type { Glyph } from '../Glyph';

type TraceStatus = 'done' | 'running' | 'failed' | 'waiting' | 'note';

type TraceStep = {
  id: string;
  label: ReactNode;
  status: TraceStatus;
  icon?: Glyph;
  detail?: ReactNode;
  defaultOpen?: boolean;
};

type TraceProps = {
  label: string;
  steps: readonly TraceStep[];
  look?: 'log' | 'joined';
  statusText?: Record<TraceStatus, string>;
  className?: string;
};

export type { TraceProps, TraceStatus, TraceStep };
