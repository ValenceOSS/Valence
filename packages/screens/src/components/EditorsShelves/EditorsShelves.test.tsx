import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { answerMusicRequests } from '@ValenceScreens/testing/answerMusicRequests';
import { EditorsShelves } from './EditorsShelves';

const PLAYLIST = {
  id: 'apple:pl.1',
  url: 'https://music.apple.com/gb/playlist/x/pl.1',
  title: 'Christmas Hits',
  curator: 'Festive Friends',
  coverUrl: null,
  leadArtist: 'Mariah Carey',
  chart: null,
  source: 'apple',
};

let fetchMock = answerMusicRequests();

beforeEach(() => {
  fetchMock = answerMusicRequests({
    '/api/music/editors': {
      shelves: [
        { title: 'Christmas is Coming', playlists: [PLAYLIST] },
        { title: null, playlists: [{ ...PLAYLIST, id: 'deezer:1', source: 'deezer' }] },
      ],
    },
  });
  vi.stubGlobal('fetch', fetchMock);
});

describe('EditorsShelves', () => {
  it('draws each row under its own heading, naming one without a heading of its own', async () => {
    renderInAnAddress(<EditorsShelves />);

    expect(await screen.findByRole('heading', { name: 'Christmas is Coming' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Popular playlists' })).toBeInTheDocument();
    expect(screen.getAllByText('Mariah Carey')).toHaveLength(2);
  });

  it('moves to a playlist at once, before it has been read', async () => {
    renderInAnAddress(<EditorsShelves />);

    const [first] = await screen.findAllByRole('button', { name: /Christmas Hits/ });

    await userEvent.click(first ?? document.body);

    expect(new URLSearchParams(window.location.search).get('listen')).toBe('editors:apple:pl.1');
    expect(fetchMock.mock.calls.some(([input]) => input === '/api/music/playlists/import')).toBe(
      false,
    );
  });

  it('sets a display name so devtools can identify it', () => {
    expect(EditorsShelves.displayName).toBe('EditorsShelves');
  });
});
