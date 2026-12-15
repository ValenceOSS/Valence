import { describe, expect, it } from 'vitest';
import { showcaseStillAt } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/showcaseStillAt';

describe('showcaseStillAt', () => {
  it('gives the backdrop of the film on the first channel now', () => {
    const now = Date.UTC(2026, 11, 15, 18, 10);

    expect(showcaseStillAt(now)).toMatch(/^\/showcase\/films\/.+-backdrop-w1280\.webp$/u);
  });

  it('gives a still at every hour of the day', () => {
    const day = Date.UTC(2026, 11, 15);

    for (let hour = 0; hour < 24; hour += 1) {
      expect(showcaseStillAt(day + hour * 3_600_000)).not.toBeNull();
    }
  });
});
