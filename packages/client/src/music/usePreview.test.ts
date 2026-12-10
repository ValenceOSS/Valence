import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { forgetTheMusicPlayer } from '@ValenceClient/music/theMusicPlayer';
import { forgetThePreviewPlayer } from '@ValenceClient/music/thePreviewPlayer';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { usePreview } from './usePreview';
import type { PreviewAudio } from '@ValenceClient/music/PreviewAudio';

afterEach(() => {
  forgetThePreviewPlayer();
  forgetTheMusicPlayer();
});

const anAudio = (): PreviewAudio => ({
  src: '',
  currentTime: 0,
  duration: Number.NaN,
  paused: true,
  play: () => Promise.resolve(),
  pause: () => {},
  addEventListener: () => {},
});

describe('usePreview', () => {
  it('says whether a song’s preview is the one playing, and starts and stops it', () => {
    installPlatform(aFakePlatform({ previewAudio: anAudio }));

    const { result } = renderHook(() => ({
      a: usePreview('/preview/a'),
      b: usePreview('/preview/b'),
    }));

    expect(result.current.a).toMatchObject({ isAvailable: true, isPlaying: false, progress: 0 });

    act(() => {
      result.current.a.toggle();
    });

    expect(result.current.a.isPlaying).toBe(true);
    expect(result.current.b.isPlaying).toBe(false);

    act(() => {
      result.current.a.toggle();
    });

    expect(result.current.a.isPlaying).toBe(false);
  });

  it('offers nothing for a song with no preview, or on a host that cannot play one', () => {
    installPlatform(aFakePlatform());

    const { result } = renderHook(() => usePreview('/preview/a'));

    expect(result.current.isAvailable).toBe(false);

    forgetThePreviewPlayer();
    installPlatform(aFakePlatform({ previewAudio: anAudio }));

    expect(renderHook(() => usePreview(null)).result.current.isAvailable).toBe(false);
  });
});
