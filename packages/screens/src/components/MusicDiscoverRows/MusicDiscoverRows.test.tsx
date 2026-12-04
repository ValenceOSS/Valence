import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { fetchMusicChart } from '@ValenceClient/requests/fetchMusicChart';
import { fetchMusicReleases } from '@ValenceClient/requests/fetchMusicReleases';
import { MusicDiscoverRows } from './MusicDiscoverRows';
import type { CatalogueTitle } from '@ValenceContracts/schemas/CatalogueTitle';

vi.mock('@ValenceClient/requests/fetchMusicChart', () => ({ fetchMusicChart: vi.fn() }));
vi.mock('@ValenceClient/requests/fetchMusicReleases', () => ({ fetchMusicReleases: vi.fn() }));

const standing = { status: 'askable', mediaId: null, requestId: null, requestState: null } as const;

const aTitle = (kind: 'album' | 'artist', id: string, title: string): CatalogueTitle => ({
  kind,
  id,
  title,
  subtitle: kind === 'album' ? 'Band' : null,
  year: null,
  overview: null,
  posterUrl: null,
  standing,
});

beforeEach(() => {
  vi.mocked(fetchMusicChart).mockImplementation((kind) =>
    Promise.resolve({
      titles:
        kind === 'album'
          ? [aTitle('album', 'apple-7', 'Pylon')]
          : [aTitle('artist', 'apple-artist:Muse', 'Muse')],
      page: 1,
      hasMore: false,
    }),
  );
  vi.mocked(fetchMusicReleases).mockResolvedValue({
    releases: [
      { title: aTitle('album', 'r1', 'Out Already'), date: '2026-11-01', isOut: true },
      { title: aTitle('album', 'r2', 'Coming Later'), date: '2099-01-01', isOut: false },
    ],
  });
});

describe('MusicDiscoverRows', () => {
  it('lays out the trending artists, the popular albums and what is out lately or coming', async () => {
    renderInAnAddress(<MusicDiscoverRows onAsk={vi.fn()} />);

    expect(await screen.findByRole('heading', { name: 'Trending artists' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Popular albums' })).toBeInTheDocument();
    expect(await screen.findByText('Out Already')).toBeInTheDocument();
    expect(screen.getByText('Coming Later')).toBeInTheDocument();
  });

  it('opens what is chosen for asking', async () => {
    const onAsk = vi.fn();

    renderInAnAddress(<MusicDiscoverRows onAsk={onAsk} />);

    await userEvent.setup().click(await screen.findByRole('button', { name: /Pylon/ }));

    expect(onAsk).toHaveBeenCalledWith('album:apple-7');
  });

  it('opens a whole chart', async () => {
    renderInAnAddress(<MusicDiscoverRows onAsk={vi.fn()} />);

    await userEvent
      .setup()
      .click(await screen.findByRole('button', { name: 'See all Popular albums' }));

    expect(window.location.search).toContain('chart');
  });

  it('draws nothing where no chart could be read', async () => {
    vi.mocked(fetchMusicChart).mockResolvedValue({ titles: [], page: 1, hasMore: false });
    vi.mocked(fetchMusicReleases).mockResolvedValue({ releases: [] });

    const { container } = renderInAnAddress(<MusicDiscoverRows onAsk={vi.fn()} />);

    await vi.waitFor(() => {
      expect(fetchMusicReleases).toHaveBeenCalled();
    });
    expect(container).toBeEmptyDOMElement();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MusicDiscoverRows.displayName).toBe('MusicDiscoverRows');
  });
});
