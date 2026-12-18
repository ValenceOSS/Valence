import { describe, expect, it } from 'vitest';
import { scrollAreaViewportStyles } from './scrollAreaViewportStyles';

describe('scrollAreaViewportStyles', () => {
  it('fades the edges it scrolls toward', () => {
    expect(scrollAreaViewportStyles({ direction: 'vertical' })).toContain('to_bottom');
    expect(scrollAreaViewportStyles({ direction: 'horizontal' })).toContain('to_right');
  });
});
