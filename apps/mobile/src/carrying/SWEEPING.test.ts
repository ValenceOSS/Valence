import { SWEEPING } from './SWEEPING';

describe('SWEEPING', () => {
  it('springs briskly and settles without overshooting', () => {
    expect(SWEEPING.stiffness).toBe(380);
    expect(SWEEPING.damping).toBeCloseTo(2 * Math.sqrt(SWEEPING.stiffness * SWEEPING.mass));
  });
});
