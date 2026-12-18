import { describe, expect, it } from 'vitest';
import { dialogHeadStyles } from './dialogHeadStyles';

describe('dialogHeadStyles', () => {
  it('tightens a compact head', () => {
    expect(dialogHeadStyles()).toContain('data-compact:gap-1');
  });
});
