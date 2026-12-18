import { describe, expect, it } from 'vitest';
import { chartStyles } from './chartStyles';

describe('chartStyles', () => {
  it('draws a chart in the colour of its tone', () => {
    expect(chartStyles({ tone: 'success' })).toContain('[--tone:var(--color-success)]');
  });

  it('falls back to the accent when no tone is given', () => {
    expect(chartStyles()).toContain('[--tone:var(--color-accent)]');
  });
});
