import { describe, expect, it } from 'vitest';
import { inSourceOrder } from './inSourceOrder';

describe('inSourceOrder', () => {
  it('reads the kinds in the order dragged', () => {
    expect(inSourceOrder(['usenet', 'soulseek', 'torrent'])).toEqual([
      'usenet',
      'soulseek',
      'torrent',
    ]);
  });

  it('refuses an order missing a kind, naming one twice, or naming what is not a kind', () => {
    expect(inSourceOrder(['usenet', 'soulseek'])).toBeNull();
    expect(inSourceOrder(['usenet', 'usenet', 'torrent'])).toBeNull();
    expect(inSourceOrder(['usenet', 'soulseek', 'direct'])).toBeNull();
  });
});
