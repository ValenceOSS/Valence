import { describe, expect, it } from 'vitest';
import { dropdownPositionerStyles } from './dropdownPositionerStyles';

describe('dropdownPositionerStyles', () => {
  it('lifts the menu above the page', () => {
    expect(dropdownPositionerStyles()).toContain('z-55');
  });

  it('takes the pointer even inside a modal that turned it off for the page', () => {
    expect(dropdownPositionerStyles()).toContain('pointer-events-auto');
  });
});
