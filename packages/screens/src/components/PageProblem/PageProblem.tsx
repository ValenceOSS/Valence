import { useEffect } from 'react';
import { reloadOnceForNewCode } from '@ValenceUI/reloadOnceForNewCode';
import { ProblemNotice } from '@ValenceScreens/components/ProblemNotice/ProblemNotice';
import { z } from 'zod';
import { isNewCodeProblem } from './isNewCodeProblem';
import type { PageProblemProps } from './PageProblem.types';

const ThrownSchema = z.object({ message: z.string() });

/**
 * What is shown in a page's place where it has failed, instead of the whole application going white,
 * saying why by what kind of failure it was, with a way to try again. Where the page failed only
 * because the code it asked for has gone, it reloads by itself once, so a page opened across a new
 * release comes back on the new code rather than stopping.
 *
 * @param error - What the page threw, where the router has it.
 */
const PageProblem = ({ error }: PageProblemProps) => {
  const thrown = ThrownSchema.safeParse(error);
  const message = thrown.success ? thrown.data.message : null;
  const isNewCode = isNewCodeProblem(message);

  useEffect(() => {
    if (isNewCode) {
      reloadOnceForNewCode(window);
    }
  }, [isNewCode]);

  return (
    <ProblemNotice
      message={message}
      size="page"
      onTryAgain={() => {
        window.location.reload();
      }}
    />
  );
};

PageProblem.displayName = 'PageProblem';

export { PageProblem };
