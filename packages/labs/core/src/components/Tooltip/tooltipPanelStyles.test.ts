import { describe, expect, it } from 'vitest';
import { tooltipPanelStyles } from './tooltipPanelStyles';

describe('tooltipPanelStyles', () => {
  it('lets the pointer pass through to the chart beneath', () => {
    expect(tooltipPanelStyles()).toContain('pointer-events-none');
  });
});
