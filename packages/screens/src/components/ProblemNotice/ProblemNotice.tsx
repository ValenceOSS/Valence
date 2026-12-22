import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';
import { describeProblem } from '@ValenceScreens/components/PageProblem/describeProblem';
import { say } from '@ValenceI18n/say';
import type { ProblemNoticeProps } from './ProblemNotice.types';

/**
 * Says where something stopped working and why, by what kind of failure it was, in place of what
 * failed rather than over the whole app, with a way to try again.
 *
 * @param message - What the failure said, where it said anything.
 * @param size - How much room the failed part took, so the notice fills the same.
 * @param onTryAgain - Asked to draw it again.
 */
const ProblemNotice = ({ message, size, onTryAgain }: ProblemNoticeProps) => {
  const { headline, reason } = describeProblem(message);

  return (
    <div
      className="flex w-full flex-1 items-center justify-center data-[size=page]:py-16"
      data-size={size}
    >
      <ErrorState
        size={size}
        title={headline}
        detail={reason}
        tryAgainLabel={say('common.tryAgain')}
        onTryAgain={onTryAgain}
      />
    </div>
  );
};

ProblemNotice.displayName = 'ProblemNotice';

export { ProblemNotice };
