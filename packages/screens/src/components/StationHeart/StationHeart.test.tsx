import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { aRadioStation } from '@ValenceScreens/testing/aRadioStation';
import { answerMusicRequests } from '@ValenceScreens/testing/answerMusicRequests';
import { StationHeart } from './StationHeart';

const favourite = vi.hoisted(() => vi.fn());

vi.mock('@ValenceScreens/radio/useFavouriteStation', () => ({
  useFavouriteStation: () => favourite,
}));

const PLAYING = {
  key: 'rb:1',
  name: 'Jazz FM',
  logoUrl: null,
  streamUrl: 'https://example.test/jazz',
  codec: 'MP3',
  bitrate: 128,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('StationHeart', () => {
  it('keeps the station playing as a favourite, from what is known of it', async () => {
    vi.stubGlobal(
      'fetch',
      answerMusicRequests({ '/api/radio/mine': { favourites: [], recent: [], own: [] } }),
    );

    renderInAnAddress(<StationHeart station={PLAYING} className="x" />);

    await userEvent.click(await screen.findByRole('button', { name: 'Add to favourites' }));

    expect(favourite).toHaveBeenCalledWith(
      expect.objectContaining({ key: 'rb:1', isFavourite: false, tags: [] }),
      true,
    );
  });

  it('lets go of a station already a favourite', async () => {
    const kept = aRadioStation({ isFavourite: true });

    vi.stubGlobal(
      'fetch',
      answerMusicRequests({ '/api/radio/mine': { favourites: [kept], recent: [], own: [] } }),
    );

    renderInAnAddress(<StationHeart station={PLAYING} />);

    await userEvent.click(await screen.findByRole('button', { name: 'Remove from favourites' }));

    expect(favourite).toHaveBeenLastCalledWith(kept, false);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(StationHeart.displayName).toBe('StationHeart');
  });
});
