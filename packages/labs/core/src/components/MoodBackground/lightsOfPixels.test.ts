import { describe, expect, it } from 'vitest';
import { lightsOfPixels } from './lightsOfPixels';

const filled = (side: number, rgb: readonly [number, number, number]) =>
  Array.from({ length: side * side * 4 }, (_, i) => (i % 4 === 3 ? 255 : (rgb[i % 4] ?? 0)));

describe('lightsOfPixels', () => {
  it('reads twenty-four zones', () => {
    const lights = lightsOfPixels(filled(24, [200, 40, 40]), 24);
    expect(lights).toHaveLength(24);
    expect(lights[0]?.at).toBe('8.3% 12.5%');
  });

  it('weighs a vivid red and drops grey', () => {
    expect(lightsOfPixels(filled(24, [200, 40, 40]), 24)[0]?.weight).toBeGreaterThan(0.5);
    expect(lightsOfPixels(filled(24, [90, 90, 90]), 24)[0]?.weight).toBe(0);
  });

  it('gives blue no weight', () => {
    expect(lightsOfPixels(filled(24, [20, 40, 220]), 24)[0]?.weight).toBe(0);
  });

  it('lifts a dim vivid zone to be seen', () => {
    const [light] = lightsOfPixels(filled(24, [60, 10, 10]), 24);
    expect(light?.color).toMatch(/^rgb\(170 /u);
  });

  it('reads a picture smaller than the grid', () => {
    expect(lightsOfPixels(filled(2, [200, 40, 40]), 2)).toHaveLength(24);
  });
});
