import { describe, expect, it } from 'vitest';
import { dropdownPositionerStyles } from './dropdownPositionerStyles';

describe('dropdownPositionerStyles', () => {
  it('lifts the menu above the page', () => {
    expect(dropdownPositionerStyles()).toContain('z-55');
  });
});
