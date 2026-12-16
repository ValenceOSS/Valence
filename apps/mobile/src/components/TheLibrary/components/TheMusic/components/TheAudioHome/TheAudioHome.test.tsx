import { render, userEvent } from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { anAudiobook } from '@ValenceClient/testing/anAudiobook';
import { aListening } from '@ValenceClient/testing/aListening';
import { fetchAlbums, fetchArtists, fetchLiked } from '@ValenceClient/music/fetchMusic';
import { fetchPlaylists } from '@ValenceClient/music/fetchPlaylists';
import { fetchMixes } from '@ValenceClient/music/fetchMixes';
import { fetchListening } from '@ValenceClient/books/fetchListening';
import { fetchAudiobookDiscovery } from '@ValenceClient/books/fetchAudiobookDiscovery';
import { fetchMyPodcasts } from '@ValenceClient/podcasts/fetchPodcasts';
import { fetchMyRadio } from '@ValenceClient/radio/fetchRadio';
import { useIsWatchingKids } from '@ValenceClient/profiles/useIsWatchingKids';
import { anAlbum } from '@ValenceMobile/testing/anAlbum';
import { anArtist } from '@ValenceMobile/testing/anArtist';
import { aPlaylist } from '@ValenceMobile/testing/aPlaylist';
import { TheAudioHome } from '@ValenceMobile/components/TheLibrary/components/TheMusic/components/TheAudioHome/TheAudioHome';
import type { MusicMixSummary } from '@ValenceContracts/schemas/MusicMix';
import type { PodcastEpisode } from '@ValenceContracts/schemas/Podcast';
import type { DiscoveredAudiobook } from '@ValenceContracts/schemas/AudiobookDiscovery';

const mockPlayEpisode = jest.fn();
const mockPlayStation = jest.fn();

jest.mock('@ValenceClient/music/fetchMusic', () => ({
  ...jest.requireActual<object>('@ValenceClient/music/fetchMusic'),
  fetchAlbums: jest.fn(),
  fetchArtists: jest.fn(),
  fetchLiked: jest.fn(),
}));
jest.mock('@ValenceClient/music/fetchPlaylists');
jest.mock('@ValenceClient/music/fetchMixes');
jest.mock('@ValenceClient/books/fetchListening');
jest.mock('@ValenceClient/books/fetchAudiobookDiscovery');
jest.mock('@ValenceClient/podcasts/fetchPodcasts');
jest.mock('@ValenceClient/radio/fetchRadio');
jest.mock('@ValenceClient/podcasts/usePlayEpisode', () => ({
  usePlayEpisode: () => mockPlayEpisode,
}));
jest.mock('@ValenceClient/profiles/useIsWatchingKids', () => ({
  useIsWatchingKids: jest.fn(() => false),
}));
jest.mock('@ValenceClient/library/useStockedKinds', () => ({
  useStockedKinds: () => ({
    films: true,
    shows: true,
    books: true,
    audiobooks: true,
    music: true,
  }),
}));

jest.mock('@ValenceClient/radio/usePlayStation', () => ({
  usePlayStation: () => mockPlayStation,
}));

const aMix = (id: string, kind: MusicMixSummary['kind']): MusicMixSummary => ({
  id,
  kind,
  title: `${id} mix`,
  detail: 'x',
  trackCount: 10,
  coverAlbumIds: [],
  coverUrls: [],
  faces: [],
});

const EPISODE: PodcastEpisode = {
  key: 'e1',
  showKey: 'itunes:1',
  showTitle: 'The Show',
  title: 'Half Heard',
  publishedAt: null,
  durationSeconds: 600,
  audioUrl: 'https://example.test/e1.mp3',
  artworkUrl: null,
  summary: null,
  positionSeconds: 60,
  isFinished: false,
};

const aDiscovered = (
  title: string,
  bookId: string | null,
  openLibraryId: number | null,
): DiscoveredAudiobook => ({
  key: title,
  title,
  author: null,
  narrators: [],
  coverUrl: null,
  releaseDate: null,
  runtimeMinutes: null,
  series: null,
  genres: [],
  bookId,
  openLibraryId,
});

const places = () => ({
  onAlbum: jest.fn(),
  onArtist: jest.fn(),
  onPlaylist: jest.fn(),
  onLiked: jest.fn(),
  onMix: jest.fn(),
  onBook: jest.fn(),
  onPodcast: jest.fn(),
  onAsk: jest.fn(),
  onAllAlbums: jest.fn(),
  onMakePlaylist: jest.fn(),
});

beforeEach(() => {
  installPlatform(aFakePlatform());
  jest.mocked(useIsWatchingKids).mockReturnValue(false);
  jest.mocked(fetchAlbums).mockResolvedValue([anAlbum()]);
  jest.mocked(fetchArtists).mockResolvedValue([anArtist({ isFavourite: true })]);
  jest.mocked(fetchLiked).mockResolvedValue([]);
  jest
    .mocked(fetchPlaylists)
    .mockResolvedValue([
      aPlaylist(),
      aPlaylist({ id: '00000000-0000-4000-8000-0000000000ab', name: 'Theirs', isMine: false }),
    ]);
  jest
    .mocked(fetchMixes)
    .mockResolvedValue([
      aMix('daily', 'daily'),
      aMix('genre', 'genre'),
      aMix('station', 'station'),
    ]);
  jest.mocked(fetchListening).mockResolvedValue([aListening()]);
  jest.mocked(fetchAudiobookDiscovery).mockResolvedValue({
    shelves: [
      { kind: 'nextInSeries', about: null, books: [aDiscovered('Next Book', 'owned', null)] },
      { kind: 'upcoming', about: null, books: [aDiscovered('Soon Book', null, 42)] },
    ],
  });
  jest.mocked(fetchMyPodcasts).mockResolvedValue({
    shows: [],
    continuing: [EPISODE],
    newest: [{ ...EPISODE, key: 'e2', title: 'Brand New' }],
  });
  jest.mocked(fetchMyRadio).mockResolvedValue({
    favourites: [
      {
        key: 'rb:1',
        name: 'Jazz FM',
        streamUrl: 'https://example.test/jazz',
        logoUrl: null,
        defaultLogoUrl: null,
        iconScope: null,
        country: null,
        tags: [],
        codec: null,
        bitrate: null,
        isFavourite: true,
        isOwn: false,
        playedAt: null,
      },
    ],
    recent: [],
    own: [],
  });
});

describe('TheAudioHome', () => {
  it('shelves everything somebody listens to', async () => {
    const drawn = await render(<TheAudioHome {...places()} />, { wrapper: CacheScope });

    for (const heading of [
      'Continue listening',
      'Made for you',
      'Next in your series',
      'Top mixes from your library',
      'Recommended stations',
      'Recently added',
      'Your playlists',
      'New episodes',
      'Coming soon',
      'Your stations',
      'Shared with you',
    ]) {
      expect(await drawn.findByText(heading)).toBeTruthy();
    }
  });

  it('shows a kids’ profile no podcast episodes, and asks for none', async () => {
    jest.mocked(useIsWatchingKids).mockReturnValue(true);
    jest.mocked(fetchMyPodcasts).mockClear();

    const drawn = await render(<TheAudioHome {...places()} />, { wrapper: CacheScope });

    expect(await drawn.findByText('Your playlists')).toBeTruthy();
    expect(drawn.queryByText('New episodes')).toBeNull();
    expect(drawn.queryByText('Half Heard')).toBeNull();
    expect(fetchMyPodcasts).not.toHaveBeenCalled();
  });

  it('opens and plays what is chosen', async () => {
    const shown = places();
    const drawn = await render(<TheAudioHome {...shown} />, { wrapper: CacheScope });

    await userEvent.press(await drawn.findByText('Half Heard'));
    await userEvent.press(await drawn.findByText('Jazz FM'));
    await userEvent.press(await drawn.findByText('Next Book'));
    await userEvent.press(await drawn.findByText('Soon Book'));
    await userEvent.press(await drawn.findByText('daily mix'));
    await userEvent.press(drawn.getByText('New playlist'));
    await userEvent.press(await drawn.findByText(anAudiobook().book.title));

    expect(mockPlayEpisode).toHaveBeenCalledWith(EPISODE);
    expect(mockPlayStation).toHaveBeenCalled();
    expect(shown.onBook).toHaveBeenCalledWith('owned');
    expect(shown.onBook).toHaveBeenCalledWith(anAudiobook().book.id);
    expect(shown.onAsk).toHaveBeenCalledWith('book', '42');
    expect(shown.onMix).toHaveBeenCalledWith('daily');
    expect(shown.onMakePlaylist).toHaveBeenCalled();
  });

  it('says there is no music yet where the library is empty', async () => {
    jest.mocked(fetchAlbums).mockResolvedValue([]);
    jest.mocked(fetchPlaylists).mockResolvedValue([]);

    const drawn = await render(<TheAudioHome {...places()} />, { wrapper: CacheScope });

    expect(await drawn.findByText('No music yet')).toBeTruthy();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TheAudioHome.displayName).toBe('TheAudioHome');
  });
});
