import { render, userEvent } from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { fetchPodcast, followPodcast } from '@ValenceClient/podcasts/fetchPodcasts';
import { APodcast } from '@ValenceMobile/components/APodcast/APodcast';
import type { PodcastEpisode } from '@ValenceContracts/schemas/Podcast';

const mockPlay = jest.fn();

jest.mock('@ValenceClient/podcasts/fetchPodcasts');
jest.mock('@ValenceClient/podcasts/usePlayEpisode', () => ({ usePlayEpisode: () => mockPlay }));

const anEpisode = (key: string, isFinished: boolean): PodcastEpisode => ({
  key,
  showKey: 'itunes:1',
  showTitle: 'The Show',
  title: `Episode ${key}`,
  publishedAt: null,
  durationSeconds: 600,
  audioUrl: `https://example.test/${key}.mp3`,
  artworkUrl: null,
  summary: null,
  positionSeconds: 0,
  isFinished,
});

const SHOW = {
  key: 'itunes:1',
  title: 'The Show',
  author: 'Somebody',
  artworkUrl: null,
  feedUrl: null,
  genre: null,
  isFollowed: false,
};

beforeEach(() => {
  installPlatform(aFakePlatform());
  mockPlay.mockReset();
});

describe('APodcast', () => {
  it('names the show and plays the first episode not yet heard', async () => {
    jest.mocked(fetchPodcast).mockResolvedValue({
      show: SHOW,
      about: null,
      episodes: [anEpisode('e1', true), anEpisode('e2', false)],
    });

    const drawn = await render(<APodcast showKey="itunes:1" onBack={jest.fn()} />, {
      wrapper: CacheScope,
    });

    expect(await drawn.findByText('Podcast · Somebody · 2 episodes')).toBeTruthy();

    await userEvent.press(drawn.getByText('Play'));

    expect(mockPlay).toHaveBeenCalledWith(anEpisode('e2', false));
  });

  it('follows the show, going back where the server did not agree', async () => {
    jest.mocked(fetchPodcast).mockResolvedValue({ show: SHOW, about: null, episodes: [] });
    jest.mocked(followPodcast).mockResolvedValue(false);

    const drawn = await render(<APodcast showKey="itunes:1" onBack={jest.fn()} />, {
      wrapper: CacheScope,
    });

    await userEvent.press(await drawn.findByText('Follow'));

    expect(followPodcast).toHaveBeenCalledWith('itunes:1', true);
    expect(await drawn.findByText('Follow')).toBeTruthy();
  });

  it('says so where the show could not be read', async () => {
    jest.mocked(fetchPodcast).mockRejectedValue(new Error('down'));

    const drawn = await render(<APodcast showKey="itunes:1" onBack={jest.fn()} />, {
      wrapper: CacheScope,
    });

    expect(await drawn.findByText('That podcast could not be read.')).toBeTruthy();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(APodcast.displayName).toBe('APodcast');
  });
});
