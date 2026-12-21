import { describe, expect, it } from 'vitest';
import { ratingStarStyles } from './ratingStarStyles';

describe('ratingStarStyles', () => {
  it('lights a star someone can pick', () => {
    expect(ratingStarStyles({ readOnly: false })).toContain('data-lit:text-(--on)');
  });

  it('packs a shown rating tight and drops the pointer', () => {
    const shown = ratingStarStyles({ readOnly: true });
    expect(shown).toContain('p-0');
    expect(shown).toContain('cursor-default');
  });
});
