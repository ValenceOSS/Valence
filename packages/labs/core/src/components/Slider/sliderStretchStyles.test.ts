import { describe, expect, it } from 'vitest';
import { sliderStretchStyles } from './sliderStretchStyles';

describe('sliderStretchStyles', () => {
  it('squares off a stretch inside a segment', () => {
    expect(sliderStretchStyles({ inSegment: true })).toContain('rounded-none');
  });
});
