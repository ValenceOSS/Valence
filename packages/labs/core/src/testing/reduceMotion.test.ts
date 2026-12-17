import { describe, expect, it } from 'vitest';
import { reduceMotion } from './reduceMotion';

describe('reduceMotion', () => {
  it('makes the page ask for less motion', () => {
    reduceMotion();
    expect(window.matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
  });

  it('can say the reader has not asked', () => {
    reduceMotion(false);
    expect(window.matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(false);
  });
});
