import { describe, expect, it } from 'vitest';
import { GUIDE_SIZES } from './GUIDE_SIZES';

describe('GUIDE_SIZES', () => {
  it('gives half an hour room for a title, and a row room for two lines', () => {
    expect(GUIDE_SIZES.hour / 2).toBeGreaterThanOrEqual(120);
    expect(GUIDE_SIZES.row).toBeGreaterThanOrEqual(56);
  });

  it('looks back less than a slot, so what is on now starts in view', () => {
    expect(GUIDE_SIZES.looksBack).toBeLessThan(GUIDE_SIZES.slot);
  });
});
