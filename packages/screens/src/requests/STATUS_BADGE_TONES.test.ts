import { describe, expect, it } from 'vitest';
import { STATUS_BADGE_TONES } from './STATUS_BADGE_TONES';

describe('STATUS_BADGE_TONES', () => {
  it('draws each status in the labs badge tone that says the same', () => {
    expect(STATUS_BADGE_TONES).toEqual({
      quiet: 'quiet',
      ended: 'ended',
      waiting: 'pending',
      busy: 'working',
      warning: 'warning',
      success: 'success',
      danger: 'error',
    });
  });
});
