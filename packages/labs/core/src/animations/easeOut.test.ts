import { describe, expect, it } from 'vitest';
import { easeOut } from './easeOut';

describe('easeOut', () => {
  it('settles quickly and eases into place', () => {
    expect(easeOut).toEqual([0.23, 1, 0.32, 1]);
  });
});
