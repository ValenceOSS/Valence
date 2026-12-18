import { describe, expect, it } from 'vitest';
import { progressRestStyles } from './progressRestStyles';

describe('progressRestStyles', () => {
  it('hides the rest of the track once there is none left', () => {
    expect(progressRestStyles({ thin: false, gone: true })).toContain('hidden');
  });
});
