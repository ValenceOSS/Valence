import { describe, expect, it } from 'vitest';
import { dialogStyles } from './dialogStyles';

describe('dialogStyles', () => {
  it('eases the dialog in from a little smaller', () => {
    expect(dialogStyles()).toContain(
      '[&:is([data-starting-style],[data-ending-style])]:[scale:0.95]',
    );
  });
});
