import { describe, expect, it } from 'vitest';
import { sliderKnobStyles } from './sliderKnobStyles';

describe('sliderKnobStyles', () => {
  it('keeps a revealed knob hidden until the slider is pointed at', () => {
    expect(sliderKnobStyles({ reveal: true })).toContain(
      'group-not-data-dragging/slider:opacity-0',
    );
  });

  it('grows a knob under a fine pointer', () => {
    expect(sliderKnobStyles({ reveal: false })).toContain('[transform:scale(1.1)]');
  });
});
