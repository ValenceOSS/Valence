import { describe, expect, it } from 'vitest';
import { TIMELINE_SIZES } from './TIMELINE_SIZES';

describe('TIMELINE_SIZES', () => {
  it('gives a week at a glance wider days than a month', () => {
    expect(TIMELINE_SIZES.day.weeks).toBeGreaterThan(TIMELINE_SIZES.day.months);
  });

  it('leaves room in a row for the show beside it', () => {
    expect(TIMELINE_SIZES.row).toBeGreaterThanOrEqual(48);
  });
});
