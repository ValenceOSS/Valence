import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { answerMusicRequests } from '@ValenceScreens/testing/answerMusicRequests';
import { PodcastView } from './PodcastView';

const play = vi.hoisted(() => vi.fn());
const notify = vi.hoisted(() => ({ failed: vi.fn() }));

vi.mock('@ValenceClient/podcasts/usePlayEpisode', () => ({ usePlayEpisode: () => play }));
vi.mock('@ValenceLabs/core/components/Toast/failed', () => ({ failed: notify.failed }));

const SHOW = {
  key: 'itunes:1',
  title: 'The Show',
  author: 'Somebody',
  artworkUrl: null,
  feedUrl: null,
  genre: null,
  isFollowed: false,
};

const EPISODE = {
  key: 'e1',
  showKey: 'itunes:1',
  showTitle: 'The Show',
  title: 'An Episode',
  publishedAt: null,
  durationSeconds: 3600,
  audioUrl: 'https://example.test/e1.mp3',
  artworkUrl: null,
  summary: 'What it is about.',
  positionSeconds: 0,
  isFinished: true,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('PodcastView', () => {
  it('names a show and who makes it, lists its episodes and plays one', async () => {
    vi.stubGlobal(
      'fetch',
      answerMusicRequests({ '/api/podcasts/shows/': { show: SHOW, episodes: [EPISODE] } }),
    );

    renderInAnAddress(<PodcastView showKey="itunes:1" />);

    expect(await screen.findByRole('heading', { name: 'The Show' })).toBeInTheDocument();
    expect(screen.getByText('Somebody')).toBeInTheDocument();
    expect(screen.getByText('What it is about.')).toBeInTheDocument();
    expect(screen.getByText('Played')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Play An Episode' }));

    expect(play).toHaveBeenCalledWith(EPISODE);
  });

  it('plays the newest episode not yet finished from the wide button, resuming it', async () => {
    const started = {
      ...EPISODE,
      key: 'e2',
      title: 'Halfway',
      isFinished: false,
      positionSeconds: 600,
    };

    vi.stubGlobal(
      'fetch',
      answerMusicRequests({
        '/api/podcasts/shows/': { show: SHOW, episodes: [EPISODE, started] },
      }),
    );

    renderInAnAddress(<PodcastView showKey="itunes:1" />);

    await userEvent.click(await screen.findByRole('button', { name: 'Resume' }));

    expect(play).toHaveBeenCalledWith(started);
    expect(screen.getByText('50 min left')).toBeInTheDocument();
  });

  it('says what the show is about, offering more only where it does not fit', async () => {
    vi.stubGlobal(
      'fetch',
      answerMusicRequests({
        '/api/podcasts/shows/': { show: SHOW, about: 'Talk. '.repeat(60), episodes: [EPISODE] },
      }),
    );

    renderInAnAddress(<PodcastView showKey="itunes:1" />);

    expect(await screen.findByText('Talk. '.repeat(60).trim())).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Show more' })).not.toBeInTheDocument();
  });

  it('follows a show', async () => {
    const answers = answerMusicRequests({
      '/api/podcasts/shows/': {
        show: { ...SHOW, author: null },
        episodes: [{ ...EPISODE, summary: null }],
      },
    });

    vi.stubGlobal('fetch', answers);

    renderInAnAddress(<PodcastView showKey="itunes:1" />);

    await userEvent.click(await screen.findByRole('button', { name: 'Follow' }));

    await vi.waitFor(() => {
      expect(answers).toHaveBeenCalledWith(
        '/api/podcasts/shows/itunes%3A1/follow',
        expect.objectContaining({ method: 'PUT' }),
      );
    });
  });

  it('says so where following could not be saved', async () => {
    const answers = answerMusicRequests({
      '/api/podcasts/shows/itunes%3A1/follow': { status: 500, body: {} },
      '/api/podcasts/shows/': { show: { ...SHOW, isFollowed: true }, episodes: [] },
    });

    vi.stubGlobal('fetch', answers);

    renderInAnAddress(<PodcastView showKey="itunes:1" />);

    await userEvent.click(await screen.findByRole('button', { name: 'Following' }));

    await vi.waitFor(() => {
      expect(notify.failed).toHaveBeenCalledWith('That couldn’t be saved. Try again.');
    });
  });

  it('says so where the show could not be read', async () => {
    vi.stubGlobal(
      'fetch',
      answerMusicRequests({ '/api/podcasts/shows/': { status: 404, body: {} } }),
    );

    renderInAnAddress(<PodcastView showKey="nope" />);

    expect(
      await screen.findByText('That podcast couldn’t be read. Its feed may be down.'),
    ).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(PodcastView.displayName).toBe('PodcastView');
  });
});
