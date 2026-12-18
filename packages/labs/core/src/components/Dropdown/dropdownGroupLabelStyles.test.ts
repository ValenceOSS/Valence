import { describe, expect, it } from 'vitest';
import { dropdownGroupLabelStyles } from './dropdownGroupLabelStyles';

describe('dropdownGroupLabelStyles', () => {
  it('sets a heading in small muted type', () => {
    expect(dropdownGroupLabelStyles()).toContain('text-muted');
  });
});
