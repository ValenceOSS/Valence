import { describe, expect, it } from 'vitest';
import { inputControlStyles } from './inputControlStyles';

describe('inputControlStyles', () => {
  it('clears the browser look so the box around it shows', () => {
    expect(inputControlStyles()).toContain('appearance-none');
  });
});
