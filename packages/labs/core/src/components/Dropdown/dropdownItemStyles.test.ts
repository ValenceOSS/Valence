import { describe, expect, it } from 'vitest';
import { dropdownItemStyles } from './dropdownItemStyles';

describe('dropdownItemStyles', () => {
  it('warms the icon when the item is pointed at', () => {
    expect(dropdownItemStyles()).toContain(
      'data-highlighted:not-data-[tone=error]:[&>svg]:text-text',
    );
  });
});
