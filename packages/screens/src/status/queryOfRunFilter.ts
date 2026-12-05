import type { JobRunFilter, JobRunStatus } from '@ValenceContracts/schemas/JobRun';

/**
 * Turns a status chosen on the jobs page into what the run history is asked for. Done means done
 * without issues, so the runs it lists are the ones counted as completed beside them, and done with
 * issues lists the rest.
 *
 * @param filter - The status chosen, or nothing for every run.
 * @returns The status and whether issues were recorded, each null where it is not narrowed.
 */
const queryOfRunFilter = (
  filter: JobRunFilter | undefined,
): { status: JobRunStatus | null; hasIssues: boolean | null } =>
  filter === undefined
    ? { status: null, hasIssues: null }
    : filter === 'completed'
      ? { status: 'completed', hasIssues: false }
      : filter === 'withIssues'
        ? { status: 'completed', hasIssues: true }
        : { status: filter, hasIssues: null };

export { queryOfRunFilter };
