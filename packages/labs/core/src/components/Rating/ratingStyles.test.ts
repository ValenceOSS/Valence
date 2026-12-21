import { describe, expect, it } from 'vitest';
import { ratingStyles } from './ratingStyles';

describe('ratingStyles', () => {
  it('sizes the stars and the gaps between them together', () => {
    const small = ratingStyles({ size: 'sm', readOnly: false });
    expect(small).toContain('[--s:16px]');
    expect(small).toContain('[--g:1px]');
  });
});
