import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MUSIC_SOURCES_DEFAULTS } from '@ValenceContracts/schemas/MusicSources';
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

beforeEach(() => {
  fetchMusicSources.mockReset().mockResolvedValue(MUSIC_SOURCES_DEFAULTS);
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
      songs: MUSIC_SOURCES_DEFAULTS.songs,
      albums: MUSIC_SOURCES_DEFAULTS.songs,
    });
    await waitFor(() => {
      expect(screen.getByRole('table', { name: 'Order for albums' })).toBeInTheDocument();
    });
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
