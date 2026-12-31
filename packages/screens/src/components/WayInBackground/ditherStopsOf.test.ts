import { describe, expect, it } from 'vitest';
import { ditherStopsOf } from '@ValenceScreens/components/WayInBackground/ditherStopsOf';

describe('ditherStopsOf', () => {
  it('runs from near black through the colour to a pale wash of it', () => {
    expect(ditherStopsOf('#d95b46')).toEqual([
      [22, 15, 14],
      [87, 40, 32],
      [176, 75, 58],
      [217, 91, 70],
      [234, 165, 153],
    ]);
  });

  it('gives nothing for a colour it cannot read', () => {
    expect(ditherStopsOf('var(--color-accent)')).toBeNull();
  });
});
