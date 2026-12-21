import { describe, expect, it } from 'vitest';
import { dialogFaceStyles } from './dialogFaceStyles';

describe('dialogFaceStyles', () => {
  it('outlines the face inside its frame', () => {
    expect(dialogFaceStyles()).toContain('after:[box-shadow:inset_0_0_0_1px_var(--color-border)]');
  });
});
