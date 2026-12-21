import { STEP_GOES_FOR } from './STEP_GOES_FOR';

describe('STEP_GOES_FOR', () => {
  it('lets a step go in a little over a tenth of a second', () => {
    expect(STEP_GOES_FOR).toBe(140);
  });
});
