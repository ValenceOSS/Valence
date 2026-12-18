import { describe, expect, it } from 'vitest';
import { dropdownHighlightStyles } from './dropdownHighlightStyles';

describe('dropdownHighlightStyles', () => {
  it('shows the pill once an item is pointed at', () => {
    expect(dropdownHighlightStyles()).toContain('data-on:opacity-100');
  });
});
