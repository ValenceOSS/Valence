import { STEP_MOVES } from './STEP_MOVES';

describe('STEP_MOVES', () => {
  it('moves a step on the same springs a carried face sweeps on', () => {
    expect(STEP_MOVES).toMatchObject({ stiffnessV: 380, dampingV: 2 * Math.sqrt(380), massV: 1 });
  });
});
