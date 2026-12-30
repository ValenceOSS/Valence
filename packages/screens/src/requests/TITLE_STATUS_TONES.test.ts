import { describe, expect, it } from 'vitest';
import { TITLE_STATUS_TONES } from './TITLE_STATUS_TONES';

describe('TITLE_STATUS_TONES', () => {
  it('colours a failed title as an error everywhere it is drawn', () => {
    expect(TITLE_STATUS_TONES.failed).toEqual({
      badge: 'error',
      meter: 'error',
    });
  });

  it('gives a status whose tone carries no mark one of its own', () => {
    expect(TITLE_STATUS_TONES.toApprove.icon).toBeDefined();
    expect(TITLE_STATUS_TONES.notFollowed.icon).toBeDefined();
  });

  it('draws what is missing as a warning in what is held', () => {
    expect(TITLE_STATUS_TONES.missing.meter).toBe('warning');
  });
});
