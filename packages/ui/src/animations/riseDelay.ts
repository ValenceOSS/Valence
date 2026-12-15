import type { CSSProperties } from 'react';

const RISE_STEP = 70;

/**
 * How long one of a run of things that rise in with `valence-rise` waits behind the ones before it,
 * so a group arrives in order rather than all at once.
 *
 * @param step - Where it stands in the run, from 0.
 * @returns The style that holds it back.
 */
const riseDelay = (step: number): CSSProperties => ({
  animationDelay: `${(step * RISE_STEP).toString()}ms`,
});

export { riseDelay };
