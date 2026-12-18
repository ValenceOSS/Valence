import { describe, expect, it } from 'vitest';
import { buttonGroupStyles } from './buttonGroupStyles';

describe('buttonGroupStyles', () => {
  it('squares the inner corners of the buttons it joins', () => {
    expect(buttonGroupStyles()).toContain('[&>.v-btn]:rounded-none');
  });

  it('keeps the hook other stylesheets look for', () => {
    expect(buttonGroupStyles()).toContain('v-btn-group');
  });
});
