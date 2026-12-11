import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { answerMusicRequests } from '@ValenceScreens/testing/answerMusicRequests';
import { PodcastGenreShelf } from './PodcastGenreShelf';

const { opened } = vi.hoisted(() => ({ opened: vi.fn() }));

vi.mock('@ValenceScreens/music/useMusicNavigation', () => ({
  useMusicNavigation: () => ({ view: { kind: 'podcasts' }, open: opened }),
}));

const aShow = (key: string, title: string) => ({
  key,
  title,
  author: null,
  artworkUrl: null,
  feedUrl: null,
  genre: null,
  isFollowed: false,
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('PodcastGenreShelf', () => {
  it('shows the top podcasts of one category, and opens the whole of its chart', async () => {
    const requests = answerMusicRequests({
      '/api/podcasts/top': { shows: [aShow('a', 'A Funny Show')], hasMore: true },
    });

    vi.stubGlobal('fetch', requests);

    renderInAnAddress(<PodcastGenreShelf genre="1303" label="Comedy" />);

    expect(await screen.findByRole('region', { name: 'Comedy' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /A Funny Show/ })).toBeInTheDocument();
    expect(
      requests.mock.calls.some(([url]) => typeof url === 'string' && url.includes('genre=1303')),
    ).toBe(true);

    await userEvent.click(screen.getByRole('button', { name: 'See all Comedy' }));

    expect(opened).toHaveBeenCalledWith({ kind: 'podcasts', chart: '1303' });
  });

  it('draws nothing where the category has no podcasts', async () => {
    const requests = answerMusicRequests({
      '/api/podcasts/top': { shows: [], hasMore: false },
    });

    vi.stubGlobal('fetch', requests);

    renderInAnAddress(<PodcastGenreShelf genre="1303" label="Comedy" />);

    await vi.waitFor(() => {
      expect(requests).toHaveBeenCalled();
    });
    expect(screen.queryByRole('region', { name: 'Comedy' })).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(PodcastGenreShelf.displayName).toBe('PodcastGenreShelf');
  });
});
