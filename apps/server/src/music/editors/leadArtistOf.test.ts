import { describe, expect, it } from 'vitest';
import { leadArtistOf } from './leadArtistOf';

const song = (artist: string) => ({ title: 't', artist, album: null });

describe('leadArtistOf', () => {
  it('takes the artist with the most songs, however their name is written', () => {
    expect(
      leadArtistOf({
        name: null,
        songs: [song('Mariah Carey'), song('Wham!'), song('mariah carey'), song('Wham!')],
        skipped: 0,
      }),
    ).toBe('Mariah Carey');
  });

  it('takes the earliest where two have as many', () => {
    expect(leadArtistOf({ name: null, songs: [song('A'), song('B')], skipped: 0 })).toBe('A');
  });

  it('gives nothing for an empty playlist', () => {
    expect(leadArtistOf({ name: null, songs: [], skipped: 0 })).toBeNull();
  });
});
