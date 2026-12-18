import { describe, expect, it } from 'vitest';
import { radioStyles } from './radioStyles';

describe('radioStyles', () => {
  it('lines the dot up with a one-line label', () => {
    expect(radioStyles({ described: false })).toContain('items-center');
  });
});
