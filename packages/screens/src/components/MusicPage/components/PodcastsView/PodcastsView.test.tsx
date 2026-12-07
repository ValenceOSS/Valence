import { screen } from '@testing-library/react';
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
    expect(screen.getByRole('button', { name: /Top Show/ })).toBeInTheDocument();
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
