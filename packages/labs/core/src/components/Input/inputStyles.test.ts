import { describe, expect, it } from 'vitest';
import { inputStyles } from './inputStyles';

describe('inputStyles', () => {
  it('draws a box whose edge darkens while it has focus', () => {
    expect(inputStyles()).toContain(
      ':has(.v-input-control:focus-visible)]:[outline:var(--focus-ring)]',
    );
  });
});
