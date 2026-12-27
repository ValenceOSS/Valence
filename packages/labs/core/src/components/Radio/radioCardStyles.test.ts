import { describe, expect, it } from 'vitest';
import { radioCardStyles } from './radioCardStyles';

describe('radioCardStyles', () => {
  it('rings a chosen card in the text colour', () => {
    expect(radioCardStyles()).toContain(
      'data-checked:[box-shadow:inset_0_0_0_1.5px_var(--color-text)]',
    );
  });
});
