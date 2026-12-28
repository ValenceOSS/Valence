import { describe, expect, it } from 'vitest';
import { openSpring } from './openSpring';

describe('openSpring', () => {
  it('springs a room open and settles within half a pixel', () => {
    expect(openSpring).toMatchObject({ type: 'spring', stiffness: 260, restDelta: 0.5 });
  });
});
