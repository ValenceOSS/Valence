import { describe, expect, it } from 'vitest';
import { sliderTrackStyles } from './sliderTrackStyles';

describe('sliderTrackStyles', () => {
  it('hides the plain bar behind segments', () => {
    expect(sliderTrackStyles({ segmented: true })).toContain('before:opacity-0');
  });

  it('thickens a plain bar under the pointer', () => {
    expect(sliderTrackStyles({ segmented: false })).toContain('before:[scale:1_1.5]');
  });
});
