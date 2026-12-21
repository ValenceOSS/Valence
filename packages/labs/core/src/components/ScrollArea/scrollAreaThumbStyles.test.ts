import { describe, expect, it } from 'vitest';
import { scrollAreaThumbStyles } from './scrollAreaThumbStyles';

describe('scrollAreaThumbStyles', () => {
  it('grows across the bar it runs along', () => {
    expect(scrollAreaThumbStyles({ orientation: 'vertical' })).toContain('w-1');
    expect(scrollAreaThumbStyles({ orientation: 'horizontal' })).toContain('h-1');
  });
});
