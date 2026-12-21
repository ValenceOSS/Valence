import { describe, expect, it } from 'vitest';
import { scrollAreaBarStyles } from './scrollAreaBarStyles';

describe('scrollAreaBarStyles', () => {
  it('shows a vertical bar only on hover or while scrolling', () => {
    const bar = scrollAreaBarStyles({ orientation: 'vertical', disabled: false });
    expect(bar).toContain('opacity-0');
    expect(bar).toContain('group-hover/scroll:opacity-100');
  });

  it('keeps a horizontal bar in view', () => {
    expect(scrollAreaBarStyles({ orientation: 'horizontal', disabled: false })).toContain(
      'opacity-100',
    );
  });

  it('dims the bar when scrolling is off', () => {
    expect(scrollAreaBarStyles({ orientation: 'vertical', disabled: true })).toContain(
      'opacity-40',
    );
  });
});
