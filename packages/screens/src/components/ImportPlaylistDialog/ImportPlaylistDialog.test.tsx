import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { importPlaylist, listListenBrainzPlaylists } from '@ValenceClient/music/importPlaylist';
import { ImportPlaylistDialog } from './ImportPlaylistDialog';

const notify = vi.hoisted(() => ({ failed: vi.fn(), worked: vi.fn() }));

vi.mock('@ValenceLabs/core/components/Toast/failed', () => ({ failed: notify.failed }));
vi.mock('@ValenceLabs/core/components/Toast/worked', () => ({ worked: notify.worked }));
vi.mock('@ValenceClient/music/importPlaylist', () => ({
  importPlaylist: vi.fn(),
  listListenBrainzPlaylists: vi.fn(),
}));

const MADE = { playlistId: 'p1', name: 'Imported', songs: 10, matched: 7, skipped: 0 };

const PLAYLIST_ID = '0b9a8a1c-1b2c-4d3e-8f4a-5b6c7d8e9f01';

beforeEach(() => {
  notify.failed.mockReset();
  notify.worked.mockReset();
  vi.mocked(importPlaylist).mockReset().mockResolvedValue({ kind: 'answered', value: MADE });
});

const drawn = () => {
  const onClose = vi.fn();
  const onImported = vi.fn();

  renderInAnAddress(<ImportPlaylistDialog isOpen onClose={onClose} onImported={onImported} />);

  return { onClose, onImported };
};

const importButton = () => screen.getByRole('button', { name: 'Import' });

describe('ImportPlaylistDialog', () => {
  it('imports a playlist file, saying what came of it', async () => {
    const { onClose, onImported } = drawn();

    expect(importButton()).toBeDisabled();

    await userEvent.upload(
      screen.getByLabelText(/Choose a file/u),
      new File(['#EXTM3U'], 'road.m3u', { type: 'audio/x-mpegurl' }),
    );
    await userEvent.type(screen.getByLabelText('Name'), ' Road Trip ', { delay: null });
    await userEvent.click(importButton());

    expect(importPlaylist).toHaveBeenCalledWith({
      source: { kind: 'file', fileName: 'road.m3u', text: '#EXTM3U' },
      keepsSynced: false,
      name: 'Road Trip',
    });
    await vi.waitFor(() => {
      expect(onImported).toHaveBeenCalledWith('p1');
    });
    expect(onClose).toHaveBeenCalled();
    expect(notify.worked).toHaveBeenCalledWith(
      'Imported 10 songs: 7 in your library, 3 to request.',
    );
  });

  it('turns away a file too big to be a playlist', async () => {
    drawn();

    const big = new File(['x'], 'huge.m3u');

    Object.defineProperty(big, 'size', { value: 50 * 1024 * 1024 });

    await userEvent.upload(screen.getByLabelText(/Choose a file/u), big);

    expect(notify.failed).toHaveBeenCalledWith('That file is too big to be a playlist.');
    expect(importButton()).toBeDisabled();
  });

  it('imports a public Spotify playlist by its link, kept in sync', async () => {
    drawn();

    await userEvent.click(screen.getByRole('button', { name: /Spotify/ }));
    await userEvent.type(screen.getByLabelText('Playlist link'), 'not a link', { delay: null });

    expect(importButton()).toBeDisabled();

    await userEvent.clear(screen.getByLabelText('Playlist link'));
    await userEvent.type(
      screen.getByLabelText('Playlist link'),
      'https://open.spotify.com/playlist/x',
      { delay: null },
    );
    await userEvent.click(screen.getByRole('switch', { name: 'Keep it in sync' }));
    await userEvent.click(importButton());

    expect(importPlaylist).toHaveBeenCalledWith({
      source: { kind: 'spotify', url: 'https://open.spotify.com/playlist/x' },
      keepsSynced: true,
    });
  });

  it('finds a ListenBrainz user’s playlists and imports the one chosen', async () => {
    vi.mocked(listListenBrainzPlaylists).mockResolvedValue({
      kind: 'answered',
      value: { playlists: [{ id: PLAYLIST_ID, title: 'Weekly Jams', isMadeForYou: true }] },
    });

    drawn();

    await userEvent.click(screen.getByRole('button', { name: /ListenBrainz/ }));
    await userEvent.type(screen.getByLabelText('Your ListenBrainz username'), 'rob', {
      delay: null,
    });
    await userEvent.click(screen.getByRole('button', { name: 'Find playlists' }));

    expect(await screen.findByText('Made for you by ListenBrainz')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Weekly Jams/ }));
    await userEvent.click(importButton());

    expect(importPlaylist).toHaveBeenCalledWith({
      source: { kind: 'listenbrainz', playlistId: PLAYLIST_ID },
      keepsSynced: false,
    });
  });

  it('says where a ListenBrainz user has no public playlists', async () => {
    vi.mocked(listListenBrainzPlaylists).mockResolvedValue({
      kind: 'refused',
      refusal: { message: 'no' },
    });

    drawn();

    await userEvent.click(screen.getByRole('button', { name: /ListenBrainz/ }));
    await userEvent.type(screen.getByLabelText('Your ListenBrainz username'), 'nobody', {
      delay: null,
    });
    await userEvent.click(screen.getByRole('button', { name: 'Find playlists' }));

    expect(
      await screen.findByText('No public playlists were found for that name.'),
    ).toBeInTheDocument();
  });

  it('imports a Last.fm user’s most played tracks, and says why where it was refused', async () => {
    vi.mocked(importPlaylist).mockResolvedValue({
      kind: 'refused',
      refusal: { message: 'That needs a Last.fm key.' },
    });

    drawn();

    await userEvent.click(screen.getByRole('button', { name: /Last\.fm/ }));
    await userEvent.type(screen.getByLabelText('Your Last.fm username'), 'rob', { delay: null });
    await userEvent.click(screen.getByRole('button', { name: 'Most played' }));
    await userEvent.click(importButton());

    expect(importPlaylist).toHaveBeenCalledWith({
      source: { kind: 'lastfm', user: 'rob', list: 'top' },
      keepsSynced: false,
    });
    await vi.waitFor(() => {
      expect(notify.failed).toHaveBeenCalledWith('That needs a Last.fm key.');
    });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ImportPlaylistDialog.displayName).toBe('ImportPlaylistDialog');
  });
});
