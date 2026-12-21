import { describe, expect, it } from 'vitest';
import { sideItemStyles } from './sideItemStyles';

describe('sideItemStyles', () => {
  it('lays the item out above the Button defaults', () => {
    expect(sideItemStyles().split(' ')).toContain('[&&]:relative');
  });
});
