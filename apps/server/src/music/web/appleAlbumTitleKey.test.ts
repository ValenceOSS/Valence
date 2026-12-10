import { describe, expect, it } from 'vitest';
import { appleAlbumTitleKey } from './appleAlbumTitleKey';

describe('appleAlbumTitleKey', () => {
  it('sets aside how Apple marks a single or an EP', () => {
    expect(appleAlbumTitleKey('Relaxed - Single')).toBe(appleAlbumTitleKey('Relaxed'));
    expect(appleAlbumTitleKey('Relaxed - EP')).toBe(appleAlbumTitleKey('Relaxed'));
  });

  it('sets aside case and an edition after the title', () => {
    expect(appleAlbumTitleKey('RELAXED (Deluxe Edition)')).toBe(appleAlbumTitleKey('Relaxed'));
  });

  it('keeps two different titles apart', () => {
    expect(appleAlbumTitleKey('Relaxed')).not.toBe(appleAlbumTitleKey('Unwound'));
  });
});
