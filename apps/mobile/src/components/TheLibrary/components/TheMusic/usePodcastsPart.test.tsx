import { render, userEvent } from '@testing-library/react-native';
import { View } from 'react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { fetchMyPodcasts, fetchTopPodcasts } from '@ValenceClient/podcasts/fetchPodcasts';
import { usePodcastsPart } from '@ValenceMobile/components/TheLibrary/components/TheMusic/usePodcastsPart';
import type { PodcastEpisode } from '@ValenceContracts/schemas/Podcast';

const play = jest.fn();

jest.mock('@ValenceClient/podcasts/fetchPodcasts');
jest.mock('@ValenceClient/podcasts/usePlayEpisode', () => ({ usePlayEpisode: () => play }));

const aShow = (key: string, title: string) => ({
  key,
  title,
  author: 'Somebody',
  artworkUrl: null,
  feedUrl: null,
  genre: null,
  isFollowed: false,
});

const EPISODE: PodcastEpisode = {
  key: 'e1',
  showKey: 'mine',
  showTitle: 'My Show',
  title: 'An Episode',
  publishedAt: null,
  durationSeconds: 600,
  audioUrl: 'https://example.test/e1.mp3',
  artworkUrl: null,
  summary: null,
  positionSeconds: 60,
  isFinished: false,
};

const Probe = ({ onPodcast }: { onPodcast: (showKey: string) => void }) => {
  const part = usePodcastsPart(onPodcast, true);

  return (
    <>
      {part.above}
      {part.tiles.map((tile) => (
        <View key={tile.key}>{tile.draw(100)}</View>
      ))}
      {part.below}
    </>
  );
};

beforeEach(() => {
  installPlatform(aFakePlatform());
  play.mockReset();
});

describe('usePodcastsPart', () => {
  it('shelves a profile’s shows and episodes, tiles the top podcasts, and reads more of them', async () => {
    const onPodcast = jest.fn();

    jest.mocked(fetchMyPodcasts).mockResolvedValue({
      shows: [aShow('mine', 'My Show')],
      continuing: [EPISODE],
      newest: [{ ...EPISODE, key: 'e2', title: 'Newest' }],
    });
    jest
      .mocked(fetchTopPodcasts)
      .mockImplementation((page) =>
        Promise.resolve({
          shows: [aShow(`top-${page.toString()}`, `Top ${page.toString()}`)],
          hasMore: page === 0,
        }),
      );

    const drawn = await render(<Probe onPodcast={onPodcast} />, { wrapper: CacheScope });

    expect(await drawn.findByText('My Show')).toBeTruthy();
    expect(drawn.getByText('Continue listening')).toBeTruthy();
    expect(drawn.getByText('Newest')).toBeTruthy();

    await userEvent.press(await drawn.findByText('Top 0'));

    expect(onPodcast).toHaveBeenCalledWith('top-0');

    await userEvent.press(drawn.getByText('Show more'));

    expect(await drawn.findByText('Top 1')).toBeTruthy();

    await userEvent.press(drawn.getByText('An Episode'));

    expect(play).toHaveBeenCalledWith(EPISODE);
  });

  it('says so where the top podcasts could not be read', async () => {
    jest.mocked(fetchMyPodcasts).mockResolvedValue({ shows: [], continuing: [], newest: [] });
    jest.mocked(fetchTopPodcasts).mockResolvedValue({ shows: [], hasMore: false });

    const drawn = await render(<Probe onPodcast={jest.fn()} />, { wrapper: CacheScope });

    expect(await drawn.findByText('The top podcasts could not be read from Apple.')).toBeTruthy();

    await userEvent.press(drawn.getByText('Try again'));

    expect(jest.mocked(fetchTopPodcasts).mock.calls.length).toBeGreaterThan(1);
  });
});
