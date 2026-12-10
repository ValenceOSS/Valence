import { describe, expect, it } from 'vitest';
import { previewAddressOf } from './previewAddressOf';

describe('previewAddressOf', () => {
  it('plays an Apple preview through this server', () => {
    expect(
      previewAddressOf('https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/a.m4a'),
    ).toBe(
      '/api/music/catalogue/previews?from=https%3A%2F%2Faudio-ssl.itunes.apple.com%2Fitunes-assets%2FAudioPreview211%2Fa.m4a',
    );
  });

  it('gives no address where there is no preview, or one that is not Apple’s', () => {
    expect(previewAddressOf(null)).toBeNull();
    expect(previewAddressOf(undefined)).toBeNull();
    expect(previewAddressOf('https://example.test/a.m4a')).toBeNull();
  });
});
