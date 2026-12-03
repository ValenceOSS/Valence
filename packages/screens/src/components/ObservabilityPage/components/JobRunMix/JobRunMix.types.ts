import type { ReactNode } from 'react';
import type { JobRunFilter } from '@ValenceContracts/schemas/JobRun';

type JobRunMixProps = {
  running?: number;
  completed: number;
  withIssues?: number;
  failed: number;
  stopped: number;
  extra?: { label: string; value: ReactNode };
  chosen?: JobRunFilter | undefined;
  onChoose?: (filter: JobRunFilter) => void;
};

export type { JobRunMixProps };
