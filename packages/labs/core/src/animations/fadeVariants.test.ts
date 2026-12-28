import { describe, expect, it } from 'vitest';
import { fadeVariants } from './fadeVariants';

describe('fadeVariants', () => {
  it('only fades', () => {
    expect(fadeVariants.shown).toEqual({ opacity: 1 });
  });
});
