import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { answerMusicRequests } from '@ValenceScreens/testing/answerMusicRequests';
import { EditorsPlaylistView } from './EditorsPlaylistView';

const PLAYLIST = {
  id: 'apple:pl.1',
  url: 'https://music.apple.com/gb/playlist/x/pl.1',
  title: 'Christmas Hits',
  curator: 'Festive Friends',
  coverUrl: null,
  leadArtist: null,
  chart: null,
  source: 'apple',
};

let fetchMock = answerMusicRequests();

beforeEach(() => {
  window.history.replaceState(null, '', '/audio?listen=editors%3Aapple%3Apl.1');
  fetchMock = answerMusicRequests({
    '/api/music/editors': { shelves: [{ title: null, playlists: [PLAYLIST] }] },
    '/api/music/playlists/import': {
      playlistId: 'p1',
      name: 'Christmas Hits',
      songs: 50,
      matched: 40,
      skipped: 0,
    },
  });
  vi.stubGlobal('fetch', fetchMock);
});

describe('EditorsPlaylistView', () => {
  it('spins while the playlist is read, then gives way to its own page', async () => {
    renderInAnAddress(<EditorsPlaylistView editorsId="apple:pl.1" />);

    expect(await screen.findByRole('status', { name: 'Christmas Hits' })).toBeInTheDocument();

    await waitFor(() => {
      expect(new URLSearchParams(window.location.search).get('listen')).toBe('playlist:p1');
    });

    const imported = fetchMock.mock.calls.find(
      ([input]) => input === '/api/music/playlists/import',
    );

    expect(JSON.stringify(imported)).toContain('isPreview');
  });

  it('says so where the playlist is no longer being shown', async () => {
    renderInAnAddress(<EditorsPlaylistView editorsId="apple:gone" />);

    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(EditorsPlaylistView.displayName).toBe('EditorsPlaylistView');
  });
});
