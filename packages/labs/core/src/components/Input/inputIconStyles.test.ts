import { describe, expect, it } from 'vitest';
import { inputIconStyles } from './inputIconStyles';

describe('inputIconStyles', () => {
  it('mutes the icon until the field is in use', () => {
    expect(inputIconStyles()).toContain('text-muted');
  });
});
