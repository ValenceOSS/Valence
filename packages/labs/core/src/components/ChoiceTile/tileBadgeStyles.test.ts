import { describe, expect, it } from 'vitest';
import { tileBadgeStyles } from './tileBadgeStyles';

describe('tileBadgeStyles', () => {
  it('rounds the glyph of a tile into a badge', () => {
    expect(tileBadgeStyles()).toContain('rounded-[50%]');
  });
});
