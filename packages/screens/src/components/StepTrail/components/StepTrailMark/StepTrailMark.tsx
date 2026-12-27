import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import type { SpinnerStatus } from '@ValenceLabs/core/components/Spinner/Spinner.types';
import { say } from '@ValenceI18n/say';
import type { StepTrailMarkKind } from '@ValenceScreens/components/StepTrail/StepTrail.types';
import type { StepTrailMarkProps } from './StepTrailMark.types';

const WORDS: Readonly<Record<StepTrailMarkKind, string>> = {
  done: say('common.done'),
  current: say('common.running'),
  failed: say('common.failed'),
  waiting: say('common.waiting'),
  locked: say('common.waiting'),
};

const STATUSES: Readonly<Record<StepTrailMarkKind, SpinnerStatus>> = {
  done: 'done',
  current: 'running',
  failed: 'failed',
  waiting: 'pending',
  locked: 'pending',
};

/**
 * The round status mark at the head of one step of a trail: done, failed, turning for the step under
 * way, and waiting for one still to come or one that waits on somebody.
 *
 * @param kind - Which of those it is.
 */
const StepTrailMark = ({ kind }: StepTrailMarkProps) => (
  <span
    aria-hidden="true"
    className="relative flex size-6 shrink-0 items-center justify-center rounded-full"
  >
    <Spinner status={STATUSES[kind]} label={WORDS[kind]} />
  </span>
);

StepTrailMark.displayName = 'StepTrailMark';

export { StepTrailMark };
