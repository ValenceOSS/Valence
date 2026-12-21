import { describe, expect, it } from 'vitest';
import { canBoostVolume } from '@ValenceClient/playback/canBoostVolume';

describe('canBoostVolume', () => {
  it.each([
    [
      'Chrome',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36',
    ],
    [
      'Edge',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36 Edg/148.0.0.0',
    ],
    [
      'Valence for desktop',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Valence/1.9.0 Chrome/148.0.0.0 Electron/41.0.0 Safari/537.36',
    ],
    [
      'Firefox',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:159.0) Gecko/20100101 Firefox/159.0',
    ],
  ])('is true for %s', (_name, userAgent) => {
    expect(canBoostVolume(userAgent, true)).toBe(true);
  });

  it.each([
    [
      'Safari',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15',
    ],
    [
      'Safari on iPhone',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1',
    ],
    [
      'Chrome on iPad, which is WebKit underneath',
      'Mozilla/5.0 (iPad; CPU OS 27_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/148.0.0.0 Mobile/15E148 Safari/604.1',
    ],
  ])('is false for %s', (_name, userAgent) => {
    expect(canBoostVolume(userAgent, true)).toBe(false);
  });

  it('is false for any browser on a page that was not served securely', () => {
    expect(
      canBoostVolume(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36',
        false,
      ),
    ).toBe(false);
  });
});
