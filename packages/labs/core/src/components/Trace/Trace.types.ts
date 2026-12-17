import type { ReactNode } from 'react';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type TraceStatus = 'done' | 'running' | 'failed' | 'waiting' | 'note';

type TraceStep = {
  id: string;
  label: ReactNode;
  status: TraceStatus;
  icon?: Glyph | undefined;
  detail?: ReactNode | undefined;
  defaultOpen?: boolean | undefined;
};

type TraceProps = {
  label: string;
  steps: readonly TraceStep[];
  look?: 'log' | 'joined' | undefined;
  statusText?: Record<TraceStatus, string> | undefined;
  className?: string | undefined;
};

export type { TraceProps, TraceStatus, TraceStep };
