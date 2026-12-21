import { describe, expect, it } from 'vitest';
import { comboboxButtonStyles } from './comboboxButtonStyles';

describe('comboboxButtonStyles', () => {
  it('shrinks the button a little while it is pressed', () => {
    expect(comboboxButtonStyles()).toContain('active:[transform:scale(0.9)]');
  });
});
