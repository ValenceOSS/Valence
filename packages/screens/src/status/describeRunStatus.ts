import type { StatusTone } from '@ValenceClient/status/StatusTone';
import type { JobRunRecord } from '@ValenceContracts/schemas/JobRun';
import { sayCount } from '@ValenceI18n/sayCount';
import { describeJobStatus } from '@ValenceScreens/status/describeJobStatus';

/**
 * Says how a run of a job ended, marking one that finished but recorded issues along the way so it
 * does not pass for a clean run.
 *
 * @param run - The run's status and how many issues it recorded.
 * @returns The words and the tone to paint them in.
 */
const describeRunStatus = (
  run: Pick<JobRunRecord, 'status' | 'issueCount'>,
): { label: string; tone: StatusTone } => {
  const issues = run.issueCount ?? 0;

  return run.status === 'completed' && issues > 0
    ? { label: sayCount('screens.status.doneWithIssues', issues), tone: 'warning' }
    : describeJobStatus(run.status);
};

export { describeRunStatus };
