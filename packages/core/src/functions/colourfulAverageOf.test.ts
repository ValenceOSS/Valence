import { describe, expect, it } from 'vitest';
import { colourfulAverageOf } from './colourfulAverageOf';

describe('colourfulAverageOf', () => {
  it('averages a picture with no colour in it as it is', () => {
    expect(colourfulAverageOf([0, 0, 0, 255, 200, 200, 200, 255])).toEqual([100, 100, 100]);
  });

  it('lets the most colourful pixel count for the most', () => {
    const average = colourfulAverageOf([255, 0, 0, 255, 255, 255, 255, 255, 255, 255, 255, 255]);

    expect(average?.[0]).toBeCloseTo(255);
    expect(average?.[1]).toBeLessThan(1);
    expect(average?.[2]).toBeLessThan(1);
  });

  it('counts each pixel only as far as it is opaque', () => {
    const average = colourfulAverageOf([0, 0, 0, 255, 200, 200, 200, 85]);

    expect(average?.[0]).toBeCloseTo(50);
    expect(average?.[1]).toBeCloseTo(50);
    expect(average?.[2]).toBeCloseTo(50);
  });

  it('adds nothing for a see-through pixel', () => {
    expect(colourfulAverageOf([10, 20, 30, 255, 255, 0, 0, 0])).toEqual([10, 20, 30]);
  });

  it('has no colour where no pixel shows', () => {
    expect(colourfulAverageOf([255, 0, 0, 0, 0, 255, 0, 0])).toBeNull();
  });

  it('has no colour where there are no pixels', () => {
    expect(colourfulAverageOf([])).toBeNull();
  });

  it('leaves out a pixel cut short at the end', () => {
    expect(colourfulAverageOf([40, 40, 40, 255, 255, 0])).toEqual([40, 40, 40]);
  });
});
