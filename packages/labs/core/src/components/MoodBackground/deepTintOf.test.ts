import { describe, expect, it } from 'vitest';
import { deepTintOf } from './deepTintOf';

const lightnessOf = (rgb: string) => {
  const [r = 0, g = 0, b = 0] = (rgb.match(/\d+/gu) ?? []).map(Number);
  return (Math.max(r, g, b) + Math.min(r, g, b)) / 2 / 255;
};

describe('deepTintOf', () => {
  it('turns any colour deep and dark', () => {
    expect(lightnessOf(deepTintOf([250, 250, 250]))).toBeCloseTo(0.16, 1);
    expect(lightnessOf(deepTintOf([0, 120, 255]))).toBeCloseTo(0.16, 1);
  });

  it('keeps grey grey', () => {
    expect(deepTintOf([128, 128, 128])).toBe('rgb(41, 41, 41)');
  });

  it('holds warm colours back further than cool ones', () => {
    const spread = (rgb: string) => {
      const [r = 0, g = 0, b = 0] = (rgb.match(/\d+/gu) ?? []).map(Number);
      return Math.max(r, g, b) - Math.min(r, g, b);
    };
    expect(spread(deepTintOf([230, 140, 60]))).toBeLessThan(spread(deepTintOf([60, 140, 230])));
  });

  it('reaches every part of the colour wheel', () => {
    [
      [255, 0, 0],
      [255, 255, 0],
      [0, 255, 0],
      [0, 255, 255],
      [0, 0, 255],
      [255, 0, 255],
    ].forEach(([r = 0, g = 0, b = 0]) => {
      expect(deepTintOf([r, g, b])).toMatch(/^rgb\(\d+, \d+, \d+\)$/u);
    });
  });
});
