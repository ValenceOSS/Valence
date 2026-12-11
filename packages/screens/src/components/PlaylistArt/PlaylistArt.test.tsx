import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlaylistSummary } from '@ValenceContracts/schemas/Playlist';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { answerMusicRequests } from '@ValenceScreens/testing/answerMusicRequests';
import { PlaylistArt } from './PlaylistArt';

const URL = 'https://music.apple.com/gb/playlist/x/pl.1';

const PLAYLIST: PlaylistSummary = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Christmas Hits',
  description: null,
  isShared: false,
  isOrdered: true,
  isMine: true,
  owner: null,
  entryCount: 0,
  lostCount: 0,
  missingCount: 100,
  durationSeconds: 0,
  artworkAlbumIds: [],
  hasOwnArtwork: false,
  catalogueUrl: null,
  isPreview: false,
  isSmart: false,
  rules: null,
  updatedAt: '2026-12-08T00:00:00.000Z',
};

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    answerMusicRequests({
      '/api/music/editors': {
        shelves: [
          {
            title: 'Christmas is Coming',
            playlists: [
              {
                id: 'apple:pl.1',
                url: URL,
                title: 'Christmas Hits',
                curator: null,
                coverUrl: null,
                source: 'apple',
                leadArtist: 'Mariah Carey',
                chart: null,
              },
            ],
          },
        ],
      },
    }),
  );
});

describe('PlaylistArt', () => {
  it('draws a playlist that follows an editors’ playlist as that playlist’s card is drawn', async () => {
    renderInAnAddress(<PlaylistArt playlist={{ ...PLAYLIST, catalogueUrl: URL }} />);

    expect(await screen.findByText('Playlist')).toBeInTheDocument();
  });

  it('draws any other playlist by its own cover', () => {
    renderInAnAddress(<PlaylistArt playlist={PLAYLIST} />);

    expect(screen.getByRole('img', { name: 'Christmas Hits' })).toBeInTheDocument();
    expect(screen.getByText('CH')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(PlaylistArt.displayName).toBe('PlaylistArt');
  });
});
