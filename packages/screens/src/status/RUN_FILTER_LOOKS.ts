import type { JobRunFilter } from '@ValenceContracts/schemas/JobRun';
import { t } from '@ValenceI18n/t';
import { describeJobStatus } from '@ValenceScreens/status/describeJobStatus';

const RUN_FILTER_LOOKS = {
  queued: { label: describeJobStatus('queued').label, dot: 'bg-busy/50' },
  running: { label: describeJobStatus('running').label, dot: 'bg-busy' },
  completed: { label: describeJobStatus('completed').label, dot: 'bg-success' },
  withIssues: { label: t('screens.status.doneWithIssuesFilter'), dot: 'bg-warning' },
  failed: { label: describeJobStatus('failed').label, dot: 'bg-danger' },
  stopped: { label: describeJobStatus('stopped').label, dot: 'bg-text-muted' },
} as const satisfies Record<JobRunFilter, { label: string; dot: string }>;

export { RUN_FILTER_LOOKS };
