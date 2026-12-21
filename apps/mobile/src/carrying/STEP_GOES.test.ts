import { STEP_GOES } from './STEP_GOES';

describe('STEP_GOES', () => {
  it('fades a step out over as long as a step takes to go', () => {
    expect(STEP_GOES.getDuration()).toBe(140);
  });
});
