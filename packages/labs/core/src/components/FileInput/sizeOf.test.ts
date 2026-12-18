import { describe, expect, it } from 'vitest';
import { sizeOf } from './sizeOf';

describe('sizeOf', () => {
  it('says small sizes in bytes', () => {
    expect(sizeOf(512)).toMatch(/512\s?B/u);
  });

  it('steps up to the largest unit that fits', () => {
    expect(sizeOf(2_400_000)).toMatch(/2\.4\s?MB/u);
    expect(sizeOf(5_000_000_000_000)).toMatch(/5,?000\s?GB/u);
  });

  it('says nothing is zero bytes', () => {
    expect(sizeOf(0)).toMatch(/0\s?B/u);
  });
});
