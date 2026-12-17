import { describe, expect, it } from 'vitest';
import { toHex } from './toHex';

describe('toHex', () => {
  it('writes pure colours', () => {
    expect(toHex({ h: 0, s: 1, v: 1 })).toBe('#ff0000');
    expect(toHex({ h: 120, s: 1, v: 1 })).toBe('#00ff00');
    expect(toHex({ h: 240, s: 1, v: 1 })).toBe('#0000ff');
  });

  it('writes black and white', () => {
    expect(toHex({ h: 0, s: 0, v: 0 })).toBe('#000000');
    expect(toHex({ h: 0, s: 0, v: 1 })).toBe('#ffffff');
  });
});
