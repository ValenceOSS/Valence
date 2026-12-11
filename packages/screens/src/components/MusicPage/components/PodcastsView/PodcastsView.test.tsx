import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { answerMusicRequests } from '@ValenceScreens/testing/answerMusicRequests';
import { PodcastsView } from './PodcastsView';

vi.mock('@ValenceClient/podcasts/usePlayEpisode', () => ({ usePlayEpisode: () => vi.fn() }));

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

describe('PodcastsView', () => {
  it('lays out a profile’s shows and the top podcasts', async () => {
    vi.stubGlobal(
      'fetch',
      answerMusicRequests({
        '/api/podcasts/mine': { shows: [aShow('mine', 'My Show')], continuing: [], newest: [] },
        '/api/podcasts/top': { shows: [aShow('top', 'Top Show')], hasMore: false },
      }),
    );

    renderInAnAddress(<PodcastsView />);

    expect(await screen.findByRole('region', { name: 'Your podcasts' })).toBeInTheDocument();
    expect(await screen.findByRole('region', { name: 'Top podcasts' })).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'Top podcasts' })).getByRole('button', {
        name: /Top Show/,
      }),
    ).toBeInTheDocument();
  });

  it('offers the whole of the top podcasts beside their row', async () => {
    vi.stubGlobal(
      'fetch',
      answerMusicRequests({
        '/api/podcasts/mine': { shows: [], continuing: [], newest: [] },
        '/api/podcasts/top': { shows: [aShow('top', 'Top Show')], hasMore: false },
      }),
    );

    renderInAnAddress(<PodcastsView />);

    expect(await screen.findByRole('button', { name: 'See all Top podcasts' })).toBeInTheDocument();
  });

  it('shows the whole of the top podcasts without the rows', async () => {
    vi.stubGlobal(
      'fetch',
      answerMusicRequests({
        '/api/podcasts/mine': { shows: [aShow('mine', 'My Show')], continuing: [], newest: [] },
        '/api/podcasts/top': { shows: [aShow('top', 'Top Show')], hasMore: false },
      }),
    );

    renderInAnAddress(<PodcastsView chart="top" />);

    expect(await screen.findByRole('region', { name: 'Top podcasts' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Your podcasts' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'See all Top podcasts' })).not.toBeInTheDocument();
  });

  it('follows the top podcasts with a row for each category, the most listened to first', async () => {
    const requests = answerMusicRequests({
      '/api/podcasts/mine': { shows: [], continuing: [], newest: [] },
      '/api/podcasts/top': { shows: [aShow('top', 'Top Show')], hasMore: true },
    });

    vi.stubGlobal('fetch', requests);

    renderInAnAddress(<PodcastsView />);

    expect(await screen.findByRole('region', { name: 'Comedy' })).toBeInTheDocument();
    expect(await screen.findByRole('region', { name: 'News' })).toBeInTheDocument();
    expect(
      requests.mock.calls.some(([url]) => typeof url === 'string' && url.includes('genre=1488')),
    ).toBe(true);
  });

  it('shows the whole chart of one category, and offers every category in alphabetical order', async () => {
    const requests = answerMusicRequests({
      '/api/podcasts/mine': { shows: [aShow('mine', 'My Show')], continuing: [], newest: [] },
      '/api/podcasts/top': { shows: [aShow('funny', 'Funny Show')], hasMore: false },
    });

    vi.stubGlobal('fetch', requests);

    renderInAnAddress(<PodcastsView chart="1303" />);

    expect(await screen.findByRole('region', { name: 'Comedy' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Your podcasts' })).not.toBeInTheDocument();
    expect(
      requests.mock.calls.every(
        ([url]) => typeof url !== 'string' || !url.includes('/top') || url.includes('genre=1303'),
      ),
    ).toBe(true);

    await userEvent.click(screen.getByRole('button', { name: 'Choose a category' }));

    const names = (await screen.findAllByRole('menuitemradio')).map((one) => one.textContent);

    expect(names[0]).toBe('Every category');
    expect(names.slice(1)).toEqual(
      names.slice(1).sort((one, other) => (one ?? '').localeCompare(other ?? '')),
    );
    expect(names).toContain('True crime');
  });

  it('searches for podcasts', async () => {
    vi.stubGlobal(
      'fetch',
      answerMusicRequests({
        '/api/podcasts/mine': { shows: [], continuing: [], newest: [] },
        '/api/podcasts/top': { shows: [], hasMore: false },
        '/api/podcasts/search': { shows: [aShow('found', 'Found Show')] },
      }),
    );

    renderInAnAddress(<PodcastsView />);

    await userEvent.type(screen.getByRole('searchbox', { name: 'Search podcasts' }), 'news', {
      delay: null,
    });

    expect(await screen.findByRole('region', { name: 'Podcasts found' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Found Show/ })).toBeInTheDocument();
  });

  it('says so where the top podcasts could not be read', async () => {
    vi.stubGlobal(
      'fetch',
      answerMusicRequests({
        '/api/podcasts/mine': { shows: [], continuing: [], newest: [] },
        '/api/podcasts/top': { shows: [], hasMore: false },
      }),
    );

    renderInAnAddress(<PodcastsView />);

    expect(
      await screen.findByText(/^The top podcasts could not be read from Apple\./u),
    ).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(PodcastsView.displayName).toBe('PodcastsView');
  });
});
