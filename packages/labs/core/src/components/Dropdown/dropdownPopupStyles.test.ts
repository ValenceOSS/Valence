import { describe, expect, it } from 'vitest';
import { dropdownPopupStyles } from './dropdownPopupStyles';

describe('dropdownPopupStyles', () => {
  it('lets each item rise in after the one before', () => {
    expect(dropdownPopupStyles()).toContain('sibling-index()');
  });
});
