import { describe, expect, it } from 'vitest';
import { inputGroupStyles } from './inputGroupStyles';

describe('inputGroupStyles', () => {
  it('rings the whole group while its input has keyboard focus', () => {
    expect(inputGroupStyles()).toContain(
      'has-[>.v-input_.v-input-control:focus-visible]:[outline:var(--focus-ring)]',
    );
  });
});
