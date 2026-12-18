import { describe, expect, it } from 'vitest';
import { progressTrackStyles } from './progressTrackStyles';

describe('progressTrackStyles', () => {
  it('thins a bar and a wave by their own amounts', () => {
    expect(progressTrackStyles({ shape: 'bar', thin: true })).toContain('h-1');
    expect(progressTrackStyles({ shape: 'wave', thin: true })).toContain('h-2.5');
  });
});
