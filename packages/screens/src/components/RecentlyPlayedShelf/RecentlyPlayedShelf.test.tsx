import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aFakeMusicPlayer } from '@ValenceClient/testing/aFakeMusicPlayer';
import { aTrack } from '@ValenceClient/testing/aTrack';
import { answerMusicRequests } from '@ValenceScreens/testing/answerMusicRequests';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { someRecentlyPlayed } from '@ValenceScreens/testing/someRecentlyPlayed';
import { RecentlyPlayedShelf } from './RecentlyPlayedShelf';

vi.mock('@ValenceClient/music/theMusicPlayer', () => ({
  theMusicPlayer: () => fake.player,
}));

let fake = aFakeMusicPlayer();

beforeEach(() => {
  fake = aFakeMusicPlayer();
  vi.stubGlobal(
    'fetch',
    answerMusicRequests({
      '/api/music/mixes/daily-1': {
        id: 'daily-1',
        kind: 'daily',
        title: 'Daily Mix 1',
        detail: 'Lorde, Radiohead and more',
        trackCount: 1,
        coverAlbumIds: [],
        tracks: [aTrack(1)],
      },
    }),
  );
});

describe('RecentlyPlayedShelf', () => {
  it('shelves each place played from lately, the latest first', () => {
    renderInAnAddress(
      <RecentlyPlayedShelf heading="Recently played" items={someRecentlyPlayed()} />,
    );

    expect(
      screen.getByRole('button', { name: 'Pure HeroinePure HeroinePure HeroineLorde' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'RadioheadRadioheadRadioheadArtist' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Road tripRoad tripPlaylist' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Daily Mix 1Daily Mix 1Lorde, Radiohead and more' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Liked SongsLiked SongsPlaylist' }),
    ).toBeInTheDocument();
  });

  it('plays a mix straight from the shelf, saying it came from that mix', async () => {
    renderInAnAddress(
      <RecentlyPlayedShelf heading="Recently played" items={someRecentlyPlayed()} />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Play Daily Mix 1' }));

    await waitFor(() => {
      expect(fake.player.play).toHaveBeenCalledWith([aTrack(1)], 0, {
        source: { kind: 'tracks', id: 'daily-1', name: 'Daily Mix 1', isMix: true },
        isOrdered: false,
      });
    });
  });

  it('shows nothing where nothing was played', () => {
    const { container } = renderInAnAddress(
      <RecentlyPlayedShelf heading="Recently played" items={[]} />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(RecentlyPlayedShelf.displayName).toBe('RecentlyPlayedShelf');
  });
});
