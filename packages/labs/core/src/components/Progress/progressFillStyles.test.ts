import { describe, expect, it } from 'vitest';
import { progressFillStyles } from './progressFillStyles';

describe('progressFillStyles', () => {
  it('slides along a bar while the amount is unknown', () => {
    expect(progressFillStyles({ shape: 'bar', known: false })).toContain('v-progress-slide');
  });

  it('flows the whole track as a wave while the amount is unknown', () => {
    expect(progressFillStyles({ shape: 'wave', known: false })).toContain('flex-1');
  });
});
