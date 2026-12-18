import { describe, expect, it } from 'vitest';
import { switchKnobStyles } from './switchKnobStyles';

describe('switchKnobStyles', () => {
  it('slides the knob to the far end when on', () => {
    expect(switchKnobStyles()).toContain('data-checked:[translate:');
  });
});
