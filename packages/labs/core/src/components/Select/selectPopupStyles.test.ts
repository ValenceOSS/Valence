import { describe, expect, it } from 'vitest';
import { selectPopupStyles } from './selectPopupStyles';

describe('selectPopupStyles', () => {
  it('keeps the list at least as wide as the field', () => {
    expect(selectPopupStyles()).toContain('min-w-(--anchor-width)');
  });
});
