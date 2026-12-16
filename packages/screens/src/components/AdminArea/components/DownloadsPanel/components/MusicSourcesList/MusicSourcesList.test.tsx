import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MUSIC_SOURCE_KINDS, MUSIC_SOURCES_DEFAULTS } from '@ValenceContracts/schemas/MusicSources';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { MusicSourcesList } from './MusicSourcesList';
import type * as Sources from '@ValenceClient/requests/fetchMusicSources';

const fetchMusicSources = vi.fn<typeof Sources.fetchMusicSources>();
const changeMusicSources = vi.fn<typeof Sources.changeMusicSources>();

vi.mock('@ValenceClient/requests/fetchMusicSources', () => ({
  fetchMusicSources: () => fetchMusicSources(),
  changeMusicSources: (...given: Parameters<typeof Sources.changeMusicSources>) =>
    changeMusicSources(...given),
}));

const EVERY = { ...MUSIC_SOURCES_DEFAULTS, available: [...MUSIC_SOURCE_KINDS] };

beforeEach(() => {
  fetchMusicSources.mockReset().mockResolvedValue(EVERY);
  changeMusicSources
    .mockReset()
    .mockImplementation((sources) => Promise.resolve({ value: sources, refusal: null }));
});

describe('MusicSourcesList', () => {
  it('lists the kinds of source in the order songs are searched, and albums all at once', async () => {
    renderInAnAddress(<MusicSourcesList />);

    const songs = await screen.findByRole('table', { name: 'Order for songs' });

    expect(songs).toHaveTextContent(/Soulseek.*Torrent.*Usenet/u);
    expect(screen.getByRole('switch', { name: 'Search albums in order' })).not.toBeChecked();
    expect(screen.queryByRole('table', { name: 'Order for albums' })).not.toBeInTheDocument();
  });

  it('gives albums the songs’ order once they are searched in order', async () => {
    renderInAnAddress(<MusicSourcesList />);

    await userEvent.click(await screen.findByRole('switch', { name: 'Search albums in order' }));

    expect(changeMusicSources).toHaveBeenCalledWith({
      ...EVERY,
      albums: MUSIC_SOURCES_DEFAULTS.songs,
    });
    await waitFor(() => {
      expect(screen.getByRole('table', { name: 'Order for albums' })).toBeInTheDocument();
    });
  });

  it('moves a kind of source with the arrow keys on its handle, saving the order and saying where it went', async () => {
    const user = userEvent.setup();

    renderInAnAddress(<MusicSourcesList />);

    const handle = await screen.findByRole('button', { name: 'Move Soulseek' });

    act(() => {
      handle.focus();
    });
    await user.keyboard('{ArrowDown}');

    expect(changeMusicSources).toHaveBeenCalledWith({
      ...EVERY,
      songs: ['torrent', 'soulseek', 'usenet'],
    });
    expect(screen.getByText('Moved to 2 of 3')).toHaveAttribute('aria-live', 'polite');
    await waitFor(() => {
      expect(screen.getByRole('table', { name: 'Order for songs' })).toHaveTextContent(
        /Torrent.*Soulseek.*Usenet/u,
      );
    });

    await user.keyboard('{ArrowUp}');

    expect(changeMusicSources).toHaveBeenLastCalledWith({
      ...EVERY,
      songs: ['soulseek', 'torrent', 'usenet'],
    });
    expect(screen.getByText('Moved to 1 of 3')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByRole('table', { name: 'Order for songs' })).toHaveTextContent(
        /Soulseek.*Torrent.*Usenet/u,
      );
    });
  });

  it('lists only the kinds of source the server has', async () => {
    fetchMusicSources.mockResolvedValue({ ...EVERY, available: ['torrent', 'usenet'] });
    renderInAnAddress(<MusicSourcesList />);

    const songs = await screen.findByRole('table', { name: 'Order for songs' });

    expect(songs).toHaveTextContent(/Torrent.*Usenet/u);
    expect(songs).not.toHaveTextContent('Soulseek');
  });

  it('shows nothing until there are two kinds of source to put in order', async () => {
    fetchMusicSources.mockResolvedValue({ ...EVERY, available: ['torrent'] });
    renderInAnAddress(<MusicSourcesList />);

    await waitFor(() => {
      expect(fetchMusicSources).toHaveBeenCalled();
    });
    await waitFor(() => {
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });
    expect(screen.queryByText('Music sources')).not.toBeInTheDocument();
  });

  it('says when the orders could not be read', async () => {
    fetchMusicSources.mockRejectedValue(new Error('down'));
    renderInAnAddress(<MusicSourcesList />);

    expect(await screen.findByRole('button', { name: /Try again/u })).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MusicSourcesList.displayName).toBe('MusicSourcesList');
  });
});
