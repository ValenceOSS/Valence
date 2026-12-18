import { describe, expect, it } from 'vitest';
import { dropdownEndStyles } from './dropdownEndStyles';

describe('dropdownEndStyles', () => {
  it('pushes the tick to the far end', () => {
    expect(dropdownEndStyles()).toContain('ms-auto');
  });
});
