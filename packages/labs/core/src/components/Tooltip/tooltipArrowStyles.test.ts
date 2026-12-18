import { describe, expect, it } from 'vitest';
import { tooltipArrowStyles } from './tooltipArrowStyles';

describe('tooltipArrowStyles', () => {
  it('turns the arrow to point up from beneath', () => {
    expect(tooltipArrowStyles()).toContain('data-[side=bottom]:[rotate:180deg]');
  });
});
