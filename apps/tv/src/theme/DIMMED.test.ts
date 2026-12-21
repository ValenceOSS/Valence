import { DIMMED } from '@ValenceTv/theme/DIMMED';

describe('DIMMED', () => {
  it('darkens what lies behind a panel by a little over half', () => {
    expect(DIMMED).toBe('rgba(0,0,0,0.55)');
  });
});
