import { describe, expect, it } from 'vitest';
import { channelsOf } from './channelsOf';

describe('channelsOf', () => {
  it('reads short and long hex', () => {
    expect(channelsOf('#f60')).toEqual([255, 102, 0]);
    expect(channelsOf(' #FF6600 ')).toEqual([255, 102, 0]);
  });

  it('reads rgb with spaces or commas', () => {
    expect(channelsOf('rgb(56 68 150)')).toEqual([56, 68, 150]);
    expect(channelsOf('rgba(1, 2, 3, 0.5)')).toEqual([1, 2, 3]);
  });

  it('gives null for what it cannot read', () => {
    expect(channelsOf('tomato')).toBeNull();
  });
});
