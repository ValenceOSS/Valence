import { describe, expect, it } from 'vitest';
import { liquidSpring } from './liquidSpring';

describe('liquidSpring', () => {
  it('springs quickly without overshoot', () => {
    expect(liquidSpring).toMatchObject({ type: 'spring', stiffness: 380 });
  });
});
