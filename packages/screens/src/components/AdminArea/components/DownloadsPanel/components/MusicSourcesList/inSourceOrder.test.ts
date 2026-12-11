import { describe, expect, it } from 'vitest';
import { inSourceOrder } from './inSourceOrder';

const ALL = ['soulseek', 'torrent', 'usenet'] as const;

describe('inSourceOrder', () => {
  it('reads the kinds in the order dragged', () => {
    expect(inSourceOrder(['usenet', 'soulseek', 'torrent'], [...ALL], ALL)).toEqual([
      'usenet',
      'soulseek',
      'torrent',
    ]);
  });

  it('keeps a kind the server lacks after those offered', () => {
    expect(inSourceOrder(['usenet', 'torrent'], [...ALL], ['torrent', 'usenet'])).toEqual([
      'usenet',
      'torrent',
      'soulseek',
    ]);
  });

  it('refuses rows missing a kind offered, naming one twice, or naming what is not offered', () => {
    expect(inSourceOrder(['usenet', 'soulseek'], [...ALL], ALL)).toBeNull();
    expect(inSourceOrder(['usenet', 'usenet', 'torrent'], [...ALL], ALL)).toBeNull();
    expect(inSourceOrder(['usenet', 'direct'], [...ALL], ['torrent', 'usenet'])).toBeNull();
  });
});
