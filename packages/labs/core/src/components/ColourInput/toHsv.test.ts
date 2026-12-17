import { describe, expect, it } from 'vitest';
import { toHex } from './toHex';
import { toHsv } from './toHsv';

describe('toHsv', () => {
  it('reads pure colours', () => {
    expect(toHsv('#ff0000')).toEqual({ h: 0, s: 1, v: 1 });
    expect(toHsv('#00ff00')).toEqual({ h: 120, s: 1, v: 1 });
    expect(toHsv('#0000ff')).toEqual({ h: 240, s: 1, v: 1 });
  });

  it('reads black without dividing by nothing', () => {
    expect(toHsv('#000000')).toEqual({ h: 0, s: 0, v: 0 });
  });

  it('comes back to the colour it was given', () => {
    expect(toHex(toHsv('#456af6'))).toBe('#456af6');
  });
});
