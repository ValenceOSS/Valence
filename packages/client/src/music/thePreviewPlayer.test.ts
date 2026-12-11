import { afterEach, describe, expect, it, vi } from 'vitest';
import { forgetTheMusicPlayer } from '@ValenceClient/music/theMusicPlayer';
import { forgetThePreviewPlayer, thePreviewPlayer } from '@ValenceClient/music/thePreviewPlayer';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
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

describe('thePreviewPlayer', () => {
  it('is one player for the whole client, playing through the audio the host hands it', () => {
    const audio = anAudio();
    const previewAudio = vi.fn(() => audio);

    installPlatform(aFakePlatform({ previewAudio }));
    thePreviewPlayer()?.toggle('/preview/a');

    expect(thePreviewPlayer()).toBe(thePreviewPlayer());
    expect(previewAudio).toHaveBeenCalledTimes(1);
    expect(audio.src).toBe('/preview/a');
  });

  it('is nothing on a host that cannot play previews', () => {
    installPlatform(aFakePlatform());

    expect(thePreviewPlayer()).toBeNull();
  });
});
