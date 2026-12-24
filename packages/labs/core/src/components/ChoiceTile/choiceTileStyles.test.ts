import { describe, expect, it } from 'vitest';
import { choiceTileStyles } from './choiceTileStyles';

describe('choiceTileStyles', () => {
  it('is square unless asked to be a wide row', () => {
    expect(choiceTileStyles()).toContain('aspect-square');
    expect(choiceTileStyles({ shape: 'wide' })).toContain('min-h-20');
    expect(choiceTileStyles({ shape: 'wide' })).not.toContain('aspect-square');
  });
});
