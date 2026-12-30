import { describe, expect, it } from 'vitest';
import { popSpring } from './popSpring';

describe('popSpring', () => {
  it('pops in with a little overshoot', () => {
    expect(popSpring).toMatchObject({ type: 'spring', stiffness: 420, damping: 18 });
  });
});
