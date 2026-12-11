import { describe, expect, it } from 'vitest';
import { discOfTrack } from './discOfTrack';

describe('discOfTrack', () => {
  it('counts a disc wherever the places start again at one', () => {
    const tracks = [{ place: 1 }, { place: 2 }, { place: 1 }, { place: 2 }, { place: 1 }];

    expect(discOfTrack(tracks, 1)).toBe(1);
    expect(discOfTrack(tracks, 2)).toBe(2);
    expect(discOfTrack(tracks, 3)).toBe(2);
    expect(discOfTrack(tracks, 4)).toBe(3);
  });

  it('gives no disc on an album of one', () => {
    expect(discOfTrack([{ place: 1 }, { place: 2 }, { place: 3 }], 2)).toBeNull();
    expect(discOfTrack([{ place: null }, { place: undefined }], 1)).toBeNull();
  });
});
