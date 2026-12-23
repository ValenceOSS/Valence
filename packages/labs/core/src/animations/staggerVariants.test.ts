import { describe, expect, it } from 'vitest';
import { staggerVariants } from './staggerVariants';

describe('staggerVariants', () => {
  it('brings children in one after another', () => {
    expect(staggerVariants.shown).toEqual({
      transition: { staggerChildren: 0.06, delayChildren: 0.04 },
    });
  });
});
