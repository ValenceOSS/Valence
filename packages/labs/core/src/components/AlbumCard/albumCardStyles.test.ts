import { describe, expect, it } from 'vitest';
import { albumCardStyles } from './albumCardStyles';

describe('albumCardStyles', () => {
  it('stacks the covers above the words and barely presses in', () => {
    expect(albumCardStyles()).toContain('flex-col');
    expect(albumCardStyles()).toContain('[transform:scale(0.98)]');
  });
});
