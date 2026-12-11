import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, userEvent } from '@testing-library/react-native';
import { podcastQueries } from '@ValenceClient/query/podcastQueries';
import { followPodcast } from '@ValenceClient/podcasts/fetchPodcasts';
import { PodcastPage } from '@ValenceTv/screens/PodcastPage/PodcastPage';
import type { PodcastDetail, PodcastEpisode } from '@ValenceContracts/schemas/Podcast';

const mockPlay = jest.fn();

jest.mock('@ValenceClient/podcasts/usePlayEpisode', () => ({ usePlayEpisode: () => mockPlay }));
jest.mock('@ValenceClient/podcasts/fetchPodcasts', () => ({
  ...jest.requireActual<object>('@ValenceClient/podcasts/fetchPodcasts'),
  followPodcast: jest.fn(),
  fetchPodcast: jest.fn(() => new Promise(() => undefined)),
}));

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

const DETAIL: PodcastDetail = {
  show: {
    key: 'itunes:1',
    title: 'The Show',
    author: 'Somebody',
    artworkUrl: 'https://example.test/art.jpg',
    feedUrl: null,
    genre: null,
    isFollowed: false,
  },
  about: null,
  episodes: [anEpisode('e1', true), anEpisode('e2', false)],
};

const draw = async (detail: PodcastDetail | null) => {
  const cache = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  const onPlayed = jest.fn();
  const onLight = jest.fn();

  if (detail !== null) {
    cache.setQueryData(podcastQueries.show('itunes:1').queryKey, detail);
  }

  const drawn = await render(
    <QueryClientProvider client={cache}>
      <PodcastPage showKey="itunes:1" onPlayed={onPlayed} onLight={onLight} />
    </QueryClientProvider>,
  );

  const [page] = drawn.container.queryAll(
    (node) => node.type === 'View' && typeof node.props.onLayout === 'function',
  );

  if (page !== undefined) {
    await fireEvent(page, 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 1920, height: 1080 } },
    });
  }

  return { drawn, onPlayed, onLight };
};

beforeEach(() => {
  mockPlay.mockReset();
});

describe('PodcastPage', () => {
  it('names the show, lights the room with its art, and plays the first episode not yet heard', async () => {
    const { drawn, onPlayed, onLight } = await draw(DETAIL);

    expect(drawn.getByText('The Show')).toBeTruthy();
    expect(drawn.getByText('Somebody')).toBeTruthy();
    expect(drawn.getByText('2 episodes')).toBeTruthy();
    expect(onLight).toHaveBeenCalledWith('https://example.test/art.jpg');

    await userEvent.press(drawn.getByRole('button', { name: 'Play' }));

    expect(mockPlay).toHaveBeenCalledWith(anEpisode('e2', false));
    expect(onPlayed).toHaveBeenCalled();
  });

  it('plays an episode chosen from the list', async () => {
    const { drawn } = await draw(DETAIL);

    await userEvent.press(drawn.getByRole('button', { name: 'Episode e1' }));

    expect(mockPlay).toHaveBeenCalledWith(anEpisode('e1', true));
  });

  it('follows the show, and goes back where the server did not agree', async () => {
    jest.mocked(followPodcast).mockResolvedValue(false);

    const { drawn } = await draw(DETAIL);

    await userEvent.press(drawn.getByRole('button', { name: 'Follow' }));

    expect(followPodcast).toHaveBeenCalledWith('itunes:1', true);
    expect(await drawn.findByRole('button', { name: 'Follow' })).toBeTruthy();
  });

  it('waits while the show is read', async () => {
    const { drawn } = await draw(null);

    expect(drawn.queryByText('The Show')).toBeNull();
  });
});
