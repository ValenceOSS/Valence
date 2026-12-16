import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { aCatalogueTitle } from '@ValenceClient/testing/aCatalogueTitle';
import { startQueue } from '@ValenceClient/music/playQueue';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { aFakeMusicPlayer } from '@ValenceClient/testing/aFakeMusicPlayer';
import { aTrack } from '@ValenceClient/testing/aTrack';
import { MusicFeature } from './MusicFeature';
import type { MusicAlbum } from '@ValenceContracts/schemas/Music';

const NEWEST: MusicAlbum = {
  id: '00000000-0000-4000-8000-00000000a1b1',
  libraryId: '00000000-0000-4000-8000-00000000f1f1',
  title: 'Even In Arcadia',
  artist: { id: '00000000-0000-4000-8000-00000000a7a7', name: 'Sleep Token', pictureUrl: null },
  year: 2025,
  genres: [],
  hasArtwork: false,
  isCompilation: false,
  trackCount: 10,
  durationSeconds: 3000,
  sizeBytes: 0,
  isExplicit: false,
  addedAt: '2026-09-18T00:00:00.000Z',
};

const NEWEST_FEATURED = {
  kind: 'album',
  album: NEWEST,
  eyebrow: 'Newest in your library',
} as const;

const PLAYING = aTrack(1, { hasLyrics: true });

describe('MusicFeature', () => {
  it('puts the newest record at the front while nothing is playing', () => {
    renderInAnAddress(
      <MusicFeature slides={[NEWEST_FEATURED]} player={aFakeMusicPlayer().player} />,
    );

    expect(screen.getByRole('region', { name: 'Newest in your library' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Even In Arcadia' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
  });

  it('keeps the newest record at the front while a song plays, leaving it to the player bar', () => {
    const { player } = aFakeMusicPlayer({
      current: PLAYING,
      isPlaying: true,
      queue: startQueue([PLAYING, aTrack(2), aTrack(3)], 0),
    });

    renderInAnAddress(<MusicFeature slides={[NEWEST_FEATURED]} player={player} />);

    expect(screen.getByRole('heading', { name: 'Even In Arcadia' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Track 1' })).not.toBeInTheDocument();
  });

  it('opens the album when its artwork is pressed', async () => {
    const { player } = aFakeMusicPlayer({ current: PLAYING, isPlaying: true });

    renderInAnAddress(<MusicFeature slides={[NEWEST_FEATURED]} player={player} />);

    await userEvent.click(screen.getByRole('button', { name: /^Open / }));

    expect(window.location.search).toContain('listen=');
  });

  it('pauses the song playing from the front of the page', async () => {
    const { player } = aFakeMusicPlayer({ current: PLAYING, isPlaying: true });

    renderInAnAddress(<MusicFeature slides={[NEWEST_FEATURED]} player={player} />);

    await userEvent.click(screen.getByRole('button', { name: 'Pause' }));

    expect(player.toggle).toHaveBeenCalled();
  });

  it('draws nothing with nothing to show', () => {
    const { container } = renderInAnAddress(
      <MusicFeature slides={[]} player={aFakeMusicPlayer().player} />,
    );

    expect(container.querySelector('section')).toBeNull();
  });

  it('goes straight to a slide when its dot is pressed', async () => {
    renderInAnAddress(
      <MusicFeature
        slides={[
          NEWEST_FEATURED,
          {
            kind: 'album',
            album: {
              ...NEWEST,
              id: '00000000-0000-4000-8000-00000000b2b2',
              title: 'Take Me Back To Eden',
            },
            eyebrow: 'Last played',
          },
        ]}
        player={aFakeMusicPlayer().player}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Show Take Me Back To Eden' }));

    expect(
      await screen.findByRole('heading', { name: 'Take Me Back To Eden' }),
    ).toBeInTheDocument();
  });

  it('moves on to the next slide by itself', async () => {
    vi.useFakeTimers();

    try {
      renderInAnAddress(
        <MusicFeature
          slides={[
            NEWEST_FEATURED,
            {
              kind: 'album',
              album: { ...NEWEST, id: '00000000-0000-4000-8000-00000000b2b2', title: 'Sundowning' },
              eyebrow: 'Last played',
            },
          ]}
          player={aFakeMusicPlayer().player}
        />,
      );

      await act(async () => {
        await vi.advanceTimersByTimeAsync(8000);
      });

      expect(screen.getByRole('heading', { name: 'Sundowning' })).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('opens a new record the library does not have, to ask for it', async () => {
    const onAsk = vi.fn();

    renderInAnAddress(
      <MusicFeature
        slides={[
          {
            kind: 'release',
            title: aCatalogueTitle({ kind: 'album', id: 'deezer-7', title: 'Caramel' }),
            eyebrow: 'New from an artist you follow',
          },
        ]}
        onAsk={onAsk}
        player={aFakeMusicPlayer().player}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Take a look' }));

    expect(onAsk).toHaveBeenCalledWith('album:deezer-7');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MusicFeature.displayName).toBe('MusicFeature');
  });

  it('leads with a mix where that is what was chosen, under the reason it leads', () => {
    renderInAnAddress(
      <MusicFeature
        slides={[
          {
            kind: 'mix',
            eyebrow: 'Made for you today',
            mix: {
              id: 'daily-1',
              kind: 'daily',
              title: 'Daily Mix 1',
              detail: 'Sleep Token, Loathe and more',
              trackCount: 50,
              coverAlbumIds: [],
              coverUrls: [],
              faces: [],
            },
          },
        ]}
        player={aFakeMusicPlayer().player}
      />,
    );

    expect(screen.getByRole('region', { name: 'Made for you today' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Daily Mix 1' })).toBeInTheDocument();
    expect(screen.getByText('Sleep Token, Loathe and more')).toBeInTheDocument();
  });
});
