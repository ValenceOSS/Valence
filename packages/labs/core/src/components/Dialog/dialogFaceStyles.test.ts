import { describe, expect, it } from 'vitest';
import { dialogFaceStyles } from './dialogFaceStyles';

describe('dialogFaceStyles', () => {
  it('rounds only the top of a sheet', () => {
    expect(dialogFaceStyles()).toContain('[.v-dialog[data-size=sheet]>&]:rounded-b-none');
  });

  it('outlines the face inside its frame', () => {
    expect(dialogFaceStyles()).toContain('after:[box-shadow:inset_0_0_0_1px_var(--color-border)]');
  });
});
