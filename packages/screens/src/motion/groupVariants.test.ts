import { describe, expect, it } from 'vitest';
import { groupVariants } from './groupVariants';

describe('groupVariants', () => {
  it('names the states a group hands down to what it holds, moving nothing itself', () => {
    expect(groupVariants).toEqual({ hidden: {}, shown: {}, gone: {} });
  });
});
