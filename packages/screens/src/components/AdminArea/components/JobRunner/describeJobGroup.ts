import type { JobGroup } from '@ValenceContracts/schemas/JobGroup';
import { t } from '@ValenceI18n/t';

const HEADINGS: Record<JobGroup, string> = {
  library: t('common.library'),
  requests: t('common.requests'),
  music: t('common.music'),
  notifications: t('common.notifications'),
  health: t('screens.jobRunner.describeJobGroup.healthChecks'),
  housekeeping: t('screens.jobRunner.describeJobGroup.housekeeping'),
  reset: t('screens.jobRunner.describeJobGroup.reset'),
};

/**
 * Names a group of jobs for the heading over it.
 *
 * @param group - The group the server put the jobs in.
 * @returns The heading to show.
 */
const describeJobGroup = (group: JobGroup): string => HEADINGS[group];

export { describeJobGroup };
