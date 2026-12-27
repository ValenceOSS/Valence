import { describe, expect, it } from 'vitest';
import { bounceSpring } from './bounceSpring';

describe('bounceSpring', () => {
  it('springs with a little overshoot', () => {
    expect(bounceSpring).toMatchObject({ type: 'spring', damping: 22 });
  });
});
