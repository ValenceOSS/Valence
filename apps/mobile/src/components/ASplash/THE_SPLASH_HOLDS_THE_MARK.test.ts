import { THE_SPLASH_HOLDS_THE_MARK } from './THE_SPLASH_HOLDS_THE_MARK';

describe('THE_SPLASH_HOLDS_THE_MARK', () => {
  it('starts with no splash holding Valence’s mark', () => {
    expect(THE_SPLASH_HOLDS_THE_MARK.isHeld).toBe(false);
  });
});
