import { describe, expect, it } from 'vitest';
import { fieldOptionalStyles } from './fieldOptionalStyles';

describe('fieldOptionalStyles', () => {
  it('sets the optional mark in a lighter weight', () => {
    expect(fieldOptionalStyles()).toContain('font-normal');
  });
});
