import { describe, expect, it } from 'vitest';
import { scrollAreaViewportStyles } from './scrollAreaViewportStyles';

describe('scrollAreaViewportStyles', () => {
  it('fades the edges it scrolls toward', () => {
    expect(scrollAreaViewportStyles({ direction: 'vertical' })).toContain('to_bottom');
    expect(scrollAreaViewportStyles({ direction: 'horizontal' })).toContain('to_right');
  });

  it('shrinks to the room it is given, so what overflows scrolls instead of spilling out', () => {
    expect(scrollAreaViewportStyles({ direction: 'vertical' })).toContain('min-h-0 flex-1');
  });
});
