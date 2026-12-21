import { describe, expect, it } from 'vitest';
import { tooltipPositionerStyles } from './tooltipPositionerStyles';

describe('tooltipPositionerStyles', () => {
  it('glides a shared tooltip between triggers', () => {
    expect(tooltipPositionerStyles({ grouped: true })).toContain('[transition:top_0.2s');
  });
});
