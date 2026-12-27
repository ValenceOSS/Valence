import type { StepTrailLine } from '@ValenceScreens/components/StepTrail/StepTrail.types';

type StepTrailLinesProps = {
  lines: readonly StepTrailLine[];
  hasNext: boolean;
  isSettled: boolean;
};

export type { StepTrailLinesProps };
