import { describe, expect, it } from 'vitest';
import { dropdownLabelStyles } from './dropdownLabelStyles';

describe('dropdownLabelStyles', () => {
  it('keeps the name on one line', () => {
    expect(dropdownLabelStyles()).toContain('whitespace-nowrap');
  });
});
