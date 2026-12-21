import { describe, expect, it } from 'vitest';
import { avatarStyles } from './avatarStyles';

describe('avatarStyles', () => {
  it('rounds a squircle by its size', () => {
    expect(avatarStyles({ shape: 'squircle' })).toContain('[corner-shape:squircle]');
  });

  it('sets a smaller count in a small avatar', () => {
    expect(avatarStyles({ size: 'xs', count: true })).toContain('text-[8px]');
  });
});
