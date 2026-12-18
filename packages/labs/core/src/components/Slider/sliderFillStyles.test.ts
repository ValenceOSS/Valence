import { describe, expect, it } from 'vitest';
import { sliderFillStyles } from './sliderFillStyles';

describe('sliderFillStyles', () => {
  it('hides the fill when segments draw it', () => {
    expect(sliderFillStyles({ segmented: true })).toContain('opacity-0');
  });
});
