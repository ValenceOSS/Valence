import { describe, expect, it } from 'vitest';
import { formatBytes } from './formatBytes';

describe('formatBytes', () => {
  it('says bytes as bytes', () => {
    expect(formatBytes(512)).toBe('512 B');
  });

  it('climbs to the unit that reads as a small number', () => {
    expect(formatBytes(1024)).toBe('1.0 KB');
    expect(formatBytes(1024 ** 2)).toBe('1.0 MB');
    expect(formatBytes(3.4 * 1024 ** 3)).toBe('3.4 GB');
  });

  it('drops the decimal once the number is large enough not to need it', () => {
    expect(formatBytes(42 * 1024 ** 2)).toBe('42 MB');
  });

  it('writes as many decimal places as it is asked for, so a running total moves as it climbs', () => {
    expect(formatBytes(6.4 * 1024 ** 3, 2)).toBe('6.40 GB');
    expect(formatBytes(20.04 * 1024 ** 3, 2)).toBe('20.04 GB');
    expect(formatBytes(511.27 * 1024 ** 2, 2)).toBe('511.27 MB');
  });

  it('writes whole bytes as whole however many places are asked for', () => {
    expect(formatBytes(512, 2)).toBe('512 B');
  });

  it('stops at terabytes rather than inventing a unit', () => {
    expect(formatBytes(5000 * 1024 ** 4)).toBe('5000 TB');
  });

  it('says nothing rather than nonsense for nothing', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(-1)).toBe('0 B');
  });

  it('says nothing rather than nonsense for a number that is not one', () => {
    expect(formatBytes(Number.NaN)).toBe('0 B');
    expect(formatBytes(Number.POSITIVE_INFINITY)).toBe('0 B');
  });
});
