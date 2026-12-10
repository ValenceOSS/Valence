import { describe, expect, it } from 'vitest';
import { isApplePreview } from './isApplePreview';

const PREVIEW =
  'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/7c/mzaf_1.plus.aac.p.m4a';

describe('isApplePreview', () => {
  it('takes an Apple Music preview', () => {
    expect(isApplePreview(PREVIEW)).toBe(true);
  });

  it('takes nothing else, however it is dressed up', () => {
    expect(isApplePreview(PREVIEW.replace('https:', 'http:'))).toBe(false);
    expect(isApplePreview('https://audio-ssl.itunes.apple.com.example.test/itunes-assets/a')).toBe(
      false,
    );
    expect(isApplePreview('https://audio-ssl.itunes.apple.com/other/a.m4a')).toBe(false);
    expect(isApplePreview('https://user@audio-ssl.itunes.apple.com/itunes-assets/a')).toBe(false);
    expect(isApplePreview('not an address')).toBe(false);
  });
});
