import { render, userEvent } from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { thePhonesMusicPlayer } from '@ValenceMobile/music/thePhonesMusicPlayer';
import { TheEpisodePlayer } from './TheEpisodePlayer';
import type { WhatIsPlaying } from '@ValenceClient/music/useWhatIsPlaying';

const EPISODE: WhatIsPlaying = {
  trackId: 'e1',
  title: 'An Episode',
  artists: [{ id: null, name: 'The Show' }],
  albumId: '',
  albumTitle: null,
  hasArtwork: false,
  positionSeconds: 100,
  durationSeconds: 600,
  isPlaying: true,
  isLoading: false,
  volume: 1,
  remote: null,
  artworkUrl: null,
  isEpisode: true,
};

beforeEach(() => {
  installPlatform(aFakePlatform());
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('TheEpisodePlayer', () => {
  it('names the episode and its show, and skips back, on and pauses', async () => {
    const player = thePhonesMusicPlayer();
    const seek = jest.spyOn(player, 'seek').mockImplementation(() => undefined);
    const toggle = jest.spyOn(player, 'toggle').mockImplementation(() => undefined);
    const drawn = await render(<TheEpisodePlayer shown={EPISODE} onBack={jest.fn()} />, {
      wrapper: CacheScope,
    });

    expect(drawn.getByText('An Episode')).toBeTruthy();
    expect(drawn.getByText('The Show')).toBeTruthy();

    await userEvent.press(drawn.getByRole('button', { name: 'Back 15 seconds' }));
    await userEvent.press(drawn.getByRole('button', { name: 'Skip forward 30 seconds' }));
    await userEvent.press(drawn.getByRole('button', { name: 'Pause' }));

    expect(seek.mock.calls).toEqual([[85], [130]]);
    expect(toggle).toHaveBeenCalled();
  });

  it('keeps within the episode when skipping near either end', async () => {
    const seek = jest.spyOn(thePhonesMusicPlayer(), 'seek').mockImplementation(() => undefined);
    const drawn = await render(
      <TheEpisodePlayer
        shown={{ ...EPISODE, positionSeconds: 5, durationSeconds: 20, isPlaying: false }}
        onBack={jest.fn()}
      />,
      { wrapper: CacheScope },
    );

    await userEvent.press(drawn.getByRole('button', { name: 'Back 15 seconds' }));
    await userEvent.press(drawn.getByRole('button', { name: 'Skip forward 30 seconds' }));

    expect(seek.mock.calls).toEqual([[0], [20]]);
    expect(drawn.getByRole('button', { name: 'Play' })).toBeTruthy();
  });

  it('says a station is live, with no way to skip', async () => {
    const drawn = await render(
      <TheEpisodePlayer
        shown={{
          ...EPISODE,
          artworkUrl: 'https://example.test/logo.png',
          live: {
            station: {
              key: 'rb:1',
              name: 'Jazz FM',
              logoUrl: null,
              streamUrl: 'https://example.test/jazz',
              codec: null,
              bitrate: null,
            },
            artworkUrl: null,
            how: null,
          },
        }}
        onBack={jest.fn()}
      />,
      { wrapper: CacheScope },
    );

    expect(drawn.getByText('Live')).toBeTruthy();
    expect(drawn.queryByRole('button', { name: 'Back 15 seconds' })).toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TheEpisodePlayer.displayName).toBe('TheEpisodePlayer');
  });
});
