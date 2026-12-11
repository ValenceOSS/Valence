import { describe, expect, it } from 'vitest';
import { SearchAskSchema } from './SearchAskSchema';

describe('SearchAskSchema', () => {
  it('reads what a client is asked to look for', () => {
    expect(
      SearchAskSchema.parse({ mode: 'music', query: '', artist: 'Björk', album: 'Homogenic' }),
    ).toEqual({ mode: 'music', query: '', artist: 'Björk', album: 'Homogenic', track: null });
  });

  it('reads the one song wanted, where only a song is', () => {
    expect(
      SearchAskSchema.parse({
        mode: 'music',
        query: '',
        artist: 'Björk',
        album: 'Homogenic',
        track: 'Jóga',
      }).track,
    ).toBe('Jóga');
  });

  it('refuses a search for anything a client cannot look for', () => {
    expect(
      SearchAskSchema.safeParse({ mode: 'movie', query: 'Arrival', artist: null, album: null })
        .success,
    ).toBe(false);
  });
});
