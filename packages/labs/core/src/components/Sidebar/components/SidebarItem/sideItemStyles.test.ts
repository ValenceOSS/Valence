import { describe, expect, it } from 'vitest';
import { sideItemStyles } from './sideItemStyles';

describe('sideItemStyles', () => {
  it('keeps the hook other rules reach for', () => {
    expect(sideItemStyles().split(' ')).toContain('v-side-item');
  });
});
