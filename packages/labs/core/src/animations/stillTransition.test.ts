import { describe, expect, it } from 'vitest';
import { stillTransition } from './stillTransition';

describe('stillTransition', () => {
  it('fades briefly rather than moving', () => {
    expect(stillTransition).toEqual({ duration: 0.18, ease: 'easeOut' });
  });
});
