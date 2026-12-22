import { describe, expect, it } from 'vitest';
import { ratingStyles } from './ratingStyles';

describe('ratingStyles', () => {
  it('sizes the stars and the gaps between them together', () => {
    const small = ratingStyles({ size: 'sm', readOnly: false });
    expect(small).toContain('[--s:16px]');
    expect(small).toContain('[--g:1px]');
  });

  it('pulls a rating that can be given back by the padding of its stars, lining them up with the words around', () => {
    expect(ratingStyles({ readOnly: false })).toContain('-mx-[3px]');
    expect(ratingStyles({ readOnly: true })).not.toContain('-mx-[3px]');
  });
});
