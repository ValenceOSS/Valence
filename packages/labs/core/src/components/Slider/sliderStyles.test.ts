import { describe, expect, it } from 'vitest';
import { sliderStyles } from './sliderStyles';

describe('sliderStyles', () => {
  it('thins the bar and knob when slim', () => {
    expect(sliderStyles({ slim: true, tone: 'page' })).toContain('[--bar:3px]');
  });

  it('whitens the fill over a picture', () => {
    expect(sliderStyles({ slim: false, tone: 'overlay' })).toContain('[--fill:var(--color-white)]');
  });
});
