import { describe, expect, it } from 'vitest';
import { dialogViewportStyles } from './dialogViewportStyles';

describe('dialogViewportStyles', () => {
  it('centres the dialog in the screen', () => {
    expect(dialogViewportStyles()).toContain('place-items-center');
  });
});
