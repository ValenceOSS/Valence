import { describe, expect, it } from 'vitest';
import { heavySpring } from './heavySpring';

describe('heavySpring', () => {
  it('springs slower for large things', () => {
    expect(heavySpring).toMatchObject({ type: 'spring', stiffness: 180 });
  });
});
