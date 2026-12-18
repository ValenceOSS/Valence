import { describe, expect, it } from 'vitest';
import { ageRatingStyles } from './ageRatingStyles';

describe('ageRatingStyles', () => {
  it('sizes the board artwork by its height', () => {
    expect(ageRatingStyles({ picture: 'sm' })).toContain('h-[22px]');
    expect(ageRatingStyles({ picture: 'lg' })).toContain('h-9');
  });

  it('leaves the written badge its own size', () => {
    expect(ageRatingStyles()).not.toContain('h-');
  });
});
