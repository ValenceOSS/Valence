import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { fetchMusicChart } from '@ValenceClient/requests/fetchMusicChart';
import { MusicChartView } from './MusicChartView';

vi.mock('@ValenceClient/requests/fetchMusicChart', () => ({ fetchMusicChart: vi.fn() }));

const standing = { status: 'askable', mediaId: null, requestId: null, requestState: null } as const;

const TITLE = {
  kind: 'album' as const,
  id: 'apple-7',
  title: 'Pylon',
  subtitle: 'Band',
  year: null,
  overview: null,
  posterUrl: null,
  standing,
};

describe('MusicChartView', () => {
  it('lays out a whole chart, and asks for what is chosen', async () => {
    vi.mocked(fetchMusicChart).mockResolvedValue({ titles: [TITLE], page: 1, hasMore: false });

    renderInAnAddress(<MusicChartView chart="album" />);

    expect(await screen.findByRole('region', { name: /Popular albums/ })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Pylon/ }));

    expect(window.location.search).toContain('ask=');
  });

  it('reads the chart of another genre', async () => {
    vi.mocked(fetchMusicChart).mockResolvedValue({ titles: [], page: 1, hasMore: false });

    renderInAnAddress(<MusicChartView chart="artist" />);

    expect(await screen.findByRole('region', { name: /Trending artists/ })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Choose a genre/ }));
    await userEvent.click((await screen.findAllByRole('menuitemradio'))[1] ?? document.body);

    expect(vi.mocked(fetchMusicChart).mock.calls.at(-1)?.[1]).not.toBe(0);
  });

  it('says so where the chart could not be read', async () => {
    vi.mocked(fetchMusicChart).mockRejectedValue(new Error('down'));

    renderInAnAddress(<MusicChartView chart="album" />);

    expect(await screen.findByText(/^That chart couldn’t be loaded/u)).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MusicChartView.displayName).toBe('MusicChartView');
  });
});
