import { describe, expect, it } from 'vitest';
import { radioItemsStyles } from './radioItemsStyles';

describe('radioItemsStyles', () => {
  it('lays tiles out in as many columns as fit', () => {
    expect(radioItemsStyles({ look: 'tiles' })).toContain('grid-cols-[');
  });

  it('wraps swatches onto new lines', () => {
    expect(radioItemsStyles({ look: 'swatches' })).toContain('flex-wrap');
  });
});
