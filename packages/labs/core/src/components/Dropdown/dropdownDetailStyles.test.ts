import { describe, expect, it } from 'vitest';
import { dropdownDetailStyles } from './dropdownDetailStyles';

describe('dropdownDetailStyles', () => {
  it('sets the detail in small muted type', () => {
    expect(dropdownDetailStyles()).toContain('text-muted');
  });
});
