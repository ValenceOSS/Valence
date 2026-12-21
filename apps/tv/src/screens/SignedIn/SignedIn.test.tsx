import { createElement as mockCreateElement, useEffect as mockUseEffect } from 'react';
import { BackHandler, Linking, Text as mockText, View as mockView } from 'react-native';
import { act, render, userEvent, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { bookQueries } from '@ValenceClient/query/bookQueries';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { screenTimeQueries } from '@ValenceClient/query/screenTimeQueries';
import type { ScreenTimeStanding } from '@ValenceContracts/schemas/ScreenTime';
import { emitPresenceEvent } from '@ValenceClient/presence/presenceEvents';
import { LibrarySchema, MediaDetailSchema } from '@ValenceContracts/schemas/Library';
import { MusicAlbumSchema } from '@ValenceContracts/schemas/Music';
import { aMediaRequest } from '@ValenceClient/testing/aMediaRequest';
import { anAudiobook } from '@ValenceClient/testing/anAudiobook';
import { Button as mockButton } from '@ValenceTv/components/Button/Button';
import { SignedIn } from '@ValenceTv/screens/SignedIn/SignedIn';
import type { Book } from '@ValenceContracts/schemas/Book';
import type { CatalogueTitle } from '@ValenceContracts/schemas/CatalogueTitle';
import type { MediaSummary } from '@ValenceContracts/schemas/Library';
import type { MediaRequest } from '@ValenceContracts/schemas/MediaRequest';
import type { Tab } from '@ValenceTv/navigation/Tab';
import type { RealtimeClient } from '@ValenceClient/realtime/createRealtimeClient';
import type { WatchPartyState } from '@ValenceClient/party/useWatchParty';
import type { Notification } from '@ValenceContracts/schemas/Notification';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';

const mockStandIn = (name: string, presses: Record<string, () => void> = {}) =>
  mockCreateElement(
    mockView,
    null,
    mockCreateElement(mockText, null, name),
    ...Object.entries(presses).map(([label, onPress]) =>
      mockCreateElement(mockButton, { key: label, label, onPress }),
    ),
  );

const mockMusic = {
  leave: jest.fn(),
  pause: jest.fn(),
  toggle: jest.fn(),
  read: () => ({ current: null, remote: null }),
};

const mockBook = {
  close: jest.fn(),
  pause: jest.fn(),
  toggle: jest.fn(),
};

const mockHeard: { now: 'music' | 'book' | null } = { now: null };

const mockHomeTab = { requestTVFocus: jest.fn() };

const mockFilmsTab = { requestTVFocus: jest.fn() };

const mockCatalogueBuilt = jest.fn();

const mockRedRising = anAudiobook().book;

const LIBRARY = '00000000-0000-4000-8000-0000000000aa';

const aMedia = (overrides: Partial<MediaSummary> = {}): MediaSummary => ({
  id: '00000000-0000-4000-8000-000000000001',
  libraryId: LIBRARY,
  title: 'Arrival',
  year: 2016,
  durationSeconds: 6960,
  width: 1920,
  height: 1080,
  videoCodec: 'h264',
  videoRange: 'SDR',
  addedAt: '2026-09-19T00:00:00.000Z',
  hasPoster: true,
  hasBackdrop: true,
  hasLogo: false,
  seriesId: null,
  ...overrides,
});

const mockArrival = aMedia();

const mockEpisode = aMedia({
  id: '00000000-0000-4000-8000-000000000002',
  title: 'Half Loop',
  seriesId: 'severance',
  seriesTitle: 'Severance',
});

const mockRequest: MediaRequest = aMediaRequest({ tmdbId: 438631 });

const mockAskable: CatalogueTitle = {
  kind: 'film',
  id: '841',
  title: 'Dune (1984)',
  subtitle: null,
  year: 1984,
  overview: null,
  posterUrl: null,
  standing: { status: 'askable', mediaId: null, requestId: null, requestState: null },
};

const mockHad: CatalogueTitle = {
  ...mockAskable,
  standing: { status: 'library', mediaId: mockArrival.id, requestId: null, requestState: null },
};

jest.mock('@ValenceClient/session/auth', () => ({
  fetchSession: () => new Promise(() => undefined),
}));

jest.mock('@ValenceClient/query/useFreshFromTheSocket', () => ({
  useFreshFromTheSocket: () => undefined,
}));

const mockAllowTheSocket = jest.fn();

jest.mock('@ValenceClient/realtime/getRealtimeClient', () => ({
  allowRealtimeClientToStart: (allowed: boolean) => {
    mockAllowTheSocket(allowed);
  },
  getRealtimeClient: () =>
    jest
      .requireActual<{ aDormantRealtimeClient: () => RealtimeClient }>(
        '@ValenceClient/realtime/aDormantRealtimeClient',
      )
      .aDormantRealtimeClient(),
}));

jest.mock('@ValenceClient/presence/watchPresence', () => ({
  watchPresence: () => () => undefined,
}));

jest.mock('@ValenceClient/music/useMusicRemote', () => ({ useMusicRemote: () => undefined }));

jest.mock('@ValenceClient/playback/fetchPreRoll', () => ({
  fetchPreRoll: jest.fn(() => Promise.resolve(null)),
}));

jest.mock('@ValenceClient/party/useListenAlong', () => ({ useListenAlong: () => undefined }));

const mockLeaveTheParty = jest.fn();

jest.mock('@ValenceClient/party/useWatchParty', () => {
  const actual = jest.requireActual<{
    useWatchParty: (client: RealtimeClient) => WatchPartyState;
  }>('@ValenceClient/party/useWatchParty');

  return {
    ...actual,
    useWatchParty: (client: RealtimeClient) => ({
      ...actual.useWatchParty(client),
      leave: mockLeaveTheParty,
    }),
  };
});

jest.mock('@ValenceClient/music/theMusicPlayer', () => ({ theMusicPlayer: () => mockMusic }));

jest.mock('@ValenceTv/music/useSystemNowPlaying', () => ({
  useSystemNowPlaying: () => undefined,
}));

jest.mock('@ValenceClient/books/theAudiobookPlayer', () => ({
  theAudiobookPlayer: () => mockBook,
  listenAs: () => undefined,
  whoIsListening: () => null,
}));

jest.mock('@ValenceClient/books/useWhatIsHeard', () => ({
  useWhatIsHeard: () => mockHeard.now,
}));

jest.mock('@ValenceTv/books/useSystemNowPlayingABook', () => ({
  useSystemNowPlayingABook: () => undefined,
}));

const mockArrivals: { arrival: Notification | null; dismiss: jest.Mock } = {
  arrival: null,
  dismiss: jest.fn(),
};

jest.mock('@ValenceTv/notifications/useArrivals', () => ({
  useArrivals: () => mockArrivals,
}));

jest.mock('@ValenceTv/components/MoodBackdrop/MoodBackdrop', () => ({
  MoodBackdrop: ({ path }: { path: string | null }) => mockStandIn(`Lit by ${path ?? 'nothing'}`),
}));

jest.mock('@ValenceTv/components/NowPlayingChip/NowPlayingChip', () => ({
  NowPlayingChip: ({ onOpen }: { onOpen: (heard: 'music' | 'book') => void }) =>
    mockStandIn('Chip', {
      'Open what is playing': () => {
        onOpen(mockHeard.now ?? 'music');
      },
    }),
}));

jest.mock('@ValenceTv/components/TopBar/TopBar', () => ({
  TopBar: ({
    onChoose,
    hasMusic,
    hasBooks,
    itemRef,
  }: {
    onChoose: (tab: Tab) => void;
    hasMusic: boolean;
    hasBooks: boolean;
    itemRef: (item: Tab, element: { requestTVFocus: () => void }) => void;
  }) =>
    mockCreateElement(
      mockView,
      {
        ref: () => {
          itemRef('home', mockHomeTab);
          itemRef('films', mockFilmsTab);
        },
      },
      mockStandIn(`${hasMusic ? 'Bar with music' : 'Bar'}${hasBooks ? ' and books' : ''}`, {
        'Go to Books': () => {
          onChoose('books');
        },
        'Go to Films': () => {
          onChoose('films');
        },
        'Go to Search': () => {
          onChoose('search');
        },
        'Go to Account': () => {
          onChoose('account');
        },
      }),
    ),
}));

jest.mock('@ValenceTv/screens/WatchHistory/WatchHistory', () => ({
  WatchHistory: ({
    onOpen,
    onPlay,
  }: {
    onOpen: (wanted: { kind: 'film' | 'show'; mediaId: string }) => void;
    onPlay: (mediaId: string, startSeconds: number) => void;
  }) =>
    mockStandIn('Watch history', {
      'Resume Arrival from history': () => {
        onPlay(mockArrival.id, 90);
      },
      'Open Arrival from history': () => {
        onOpen({ kind: 'film', mediaId: mockArrival.id });
      },
    }),
}));

jest.mock('@ValenceTv/screens/Home/Home', () => ({
  Home: ({
    watchable,
    onOpen,
    onPlay,
    onFeature,
  }: {
    watchable: readonly string[];
    onOpen: (media: MediaSummary) => void;
    onPlay: (media: MediaSummary, startSeconds: number) => void;
    onFeature: (media: MediaSummary) => void;
  }) =>
    mockStandIn(`Home of ${watchable.join(', ')}`, {
      'Open Arrival': () => {
        onOpen(mockArrival);
      },
      'Open an episode': () => {
        onOpen(mockEpisode);
      },
      'Play Arrival': () => {
        onPlay(mockArrival, 30);
      },
      'Feature Arrival': () => {
        onFeature(mockArrival);
      },
    }),
}));

jest.mock('@ValenceTv/screens/Catalogue/Catalogue', () => ({
  Catalogue: ({ kind }: { kind: string }) => {
    mockUseEffect(() => {
      mockCatalogueBuilt(kind);
    }, [kind]);

    return mockStandIn(`Catalogue of ${kind}`);
  },
}));

jest.mock('@ValenceTv/screens/Account/Account', () => ({
  Account: ({
    onHistory,
    onOpenRequest,
    onChangeServer,
    isShown,
  }: {
    onHistory: () => void;
    onOpenRequest: (request: MediaRequest) => void;
    onChangeServer: () => void;
    isShown: boolean;
  }) =>
    mockStandIn(`Account, ${isShown ? 'shown' : 'hidden'}`, {
      'Whole history': onHistory,
      'Open my request': () => {
        onOpenRequest(mockRequest);
      },
      'Change server': onChangeServer,
    }),
}));

jest.mock('@ValenceTv/screens/Search/Search', () => ({
  Search: ({ onAsk }: { onAsk: (title: CatalogueTitle) => void }) =>
    mockStandIn('Search', {
      'Ask for Dune': () => {
        onAsk(mockAskable);
      },
      'Ask for one we have': () => {
        onAsk(mockHad);
      },
    }),
}));

jest.mock('@ValenceTv/screens/FilmPage/FilmPage', () => ({
  FilmPage: ({
    mediaId,
    onPlay,
  }: {
    mediaId: string;
    onPlay: (media: MediaSummary, startSeconds: number) => void;
  }) =>
    mockStandIn(`Film ${mediaId}`, {
      'Play the film': () => {
        onPlay(mockArrival, 0);
      },
    }),
}));

jest.mock('@ValenceTv/screens/ShowPage/ShowPage', () => ({
  ShowPage: ({ libraryId, showId }: { libraryId: string; showId: string }) =>
    mockStandIn(`Show ${showId} in ${libraryId}`),
}));

jest.mock('@ValenceTv/screens/AskPage/AskPage', () => ({
  AskPage: ({ kind, id }: { kind: string; id: string }) => mockStandIn(`Ask for ${kind} ${id}`),
}));

jest.mock('@ValenceTv/screens/Music/Music', () => ({ Music: () => mockStandIn('Music') }));

jest.mock('@ValenceTv/screens/Books/Books', () => ({
  Books: ({ onOpen }: { onOpen: (book: Book) => void }) =>
    mockStandIn('Books', {
      'Open Red Rising': () => {
        onOpen(mockRedRising);
      },
    }),
}));

jest.mock('@ValenceTv/screens/BookPage/BookPage', () => ({
  BookPage: ({ bookId, onListen }: { bookId: string; onListen: () => void }) =>
    mockStandIn(`Book ${bookId}`, { Listen: onListen }),
}));

jest.mock('@ValenceTv/screens/Listening/Listening', () => ({
  Listening: () => mockStandIn('Listening'),
}));

jest.mock('@ValenceTv/screens/MusicCollection/MusicCollection', () => ({
  MusicCollection: () => mockStandIn('Music collection'),
}));

jest.mock('@ValenceTv/screens/NowPlaying/NowPlaying', () => ({
  NowPlaying: () => mockStandIn('Now playing'),
}));

jest.mock('@ValenceTv/screens/Player/Player', () => ({
  Player: ({
    mediaId,
    startSeconds,
    startedFrom,
    audioLanguage,
    onLeave,
    onNext,
  }: {
    mediaId: string;
    startSeconds: number;
    startedFrom?: string;
    audioLanguage?: string;
    onLeave: () => void;
    onNext?: (episode: { id: string }, carriedOn: number, audioLanguage?: string) => void;
  }) =>
    mockStandIn(
      `Playing ${mediaId} from ${startSeconds.toString()}${startedFrom === undefined ? '' : `, started from ${startedFrom}`}${audioLanguage === undefined ? '' : `, heard in ${audioLanguage}`}`,
      {
        'Stop playing': onLeave,
        'Play the next episode': () => {
          onNext?.({ id: 'the-next-episode' }, 0, audioLanguage);
        },
      },
    ),
}));

const USER = { id: 'me', name: 'Marques', email: 'marques@example.com', emailVerified: true };

const aLibrary = (id: string, kind: 'movies' | 'shows' | 'music' | 'books') =>
  LibrarySchema.parse({
    id,
    name: kind,
    kind,
    path: `/media/${kind}`,
    itemCount: 1,
    lastScannedAt: null,
    defaultAudioLanguage: null,
    filesAtOnce: null,
  });

const FILMS = '00000000-0000-4000-8000-0000000000f1';

const SHOWS = '00000000-0000-4000-8000-0000000000f2';

const SONGS = '00000000-0000-4000-8000-0000000000f3';

const BOOKS = '00000000-0000-4000-8000-0000000000f4';

const AN_ALBUM = MusicAlbumSchema.parse({
  id: '00000000-0000-4000-8000-0000000000b1',
  libraryId: SONGS,
  title: 'Take Me Back To Eden',
  artist: { id: '00000000-0000-4000-8000-0000000000b2', name: 'Sleep Token' },
  year: 2023,
  genres: [],
  hasArtwork: true,
  isCompilation: false,
  trackCount: 12,
  durationSeconds: 3600,
  sizeBytes: 1,
  isExplicit: false,
  addedAt: '2026-09-23T00:00:00.000Z',
});

const COUNTING: ScreenTimeStanding = {
  state: 'counting',
  allowanceSeconds: 3600,
  usedSeconds: 3000,
  leftSeconds: 600,
  bedtime: null,
  secondsUntilChange: null,
  mayAskForMore: true,
};

const UP: ScreenTimeStanding = {
  ...COUNTING,
  state: 'up',
  usedSeconds: 3600,
  leftSeconds: 0,
};

const aCache = ({
  withMusic = false,
  withBooks = false,
}: { withMusic?: boolean; withBooks?: boolean } = {}): QueryClient => {
  const cache = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });

  cache.setQueryData(libraryQueries.all().queryKey, [
    aLibrary(FILMS, 'movies'),
    aLibrary(SHOWS, 'shows'),
    ...(withMusic ? [aLibrary(SONGS, 'music')] : []),
    ...(withBooks ? [aLibrary(BOOKS, 'books')] : []),
  ]);
  cache.setQueryData(bookQueries.inLibrary(BOOKS).queryKey, [mockRedRising]);
  cache.setQueryData(profileQueries.watching().queryKey, null);
  cache.setQueryData(musicQueries.albums('recent').queryKey, withMusic ? [AN_ALBUM] : []);

  return cache;
};

const drawSignedIn = (cache: QueryClient = aCache(), told: { onChangeServer?: () => void } = {}) =>
  render(
    <QueryClientProvider client={cache}>
      <SignedIn
        user={USER}
        onChangeServer={told.onChangeServer ?? jest.fn()}
        isArriving={false}
        onFaceAt={jest.fn()}
        onMarkAt={jest.fn()}
      />
    </QueryClientProvider>,
  );

let pressMenu: () => void = () => undefined;

beforeEach(() => {
  jest.spyOn(global, 'fetch').mockImplementation(() => new Promise(() => undefined));
  jest.spyOn(Linking, 'getInitialURL').mockResolvedValue(null);
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_, heard) => {
    pressMenu = () => {
      heard({ type: 'hardwareBackPress', timeStamp: 0 });
    };

    return { remove: () => undefined };
  });
  mockMusic.leave.mockClear();
  mockMusic.pause.mockClear();
  mockLeaveTheParty.mockClear();
  mockBook.close.mockClear();
  mockBook.pause.mockClear();
  mockHeard.now = null;
  mockArrivals.arrival = null;
  mockArrivals.dismiss.mockClear();
});

afterEach(() => {
  jest.restoreAllMocks();
  pressMenu = () => undefined;
});

describe('SignedIn', () => {
  it('starts on the front page, of the libraries holding something to watch', async () => {
    const drawn = await drawSignedIn(aCache({ withMusic: true }));

    expect(drawn.getByText(`Home of ${FILMS}, ${SHOWS}`)).toBeTruthy();
    expect(drawn.getByText('Bar with music')).toBeTruthy();
  });

  it('offers music only where there is some to listen to', async () => {
    const drawn = await drawSignedIn(aCache({ withMusic: false }));

    expect(drawn.getByText('Bar')).toBeTruthy();
  });

  it('shows the part chosen in the bar', async () => {
    const drawn = await drawSignedIn();

    expect(drawn.queryByText('Catalogue of films')).toBeNull();

    await userEvent.press(drawn.getByRole('button', { name: 'Go to Films' }));

    expect(drawn.getByText('Catalogue of films')).toBeTruthy();
  });

  it('opens a film’s page over the front page, and goes back with Menu', async () => {
    const drawn = await drawSignedIn();

    await userEvent.press(drawn.getByRole('button', { name: 'Open Arrival' }));

    expect(drawn.getByText(`Film ${mockArrival.id}`)).toBeTruthy();
    expect(drawn.getByText(`Lit by /api/media/${mockArrival.id}/image/backdrop`)).toBeTruthy();

    await act(() => {
      pressMenu();
    });

    expect(drawn.queryByText(`Film ${mockArrival.id}`)).toBeNull();
  });

  it('opens a programme for an episode', async () => {
    const drawn = await drawSignedIn();

    await userEvent.press(drawn.getByRole('button', { name: 'Open an episode' }));

    expect(drawn.getByText(`Show severance in ${LIBRARY}`)).toBeTruthy();
  });

  it('plays over everything, pausing music, and goes back to where it was when it ends', async () => {
    const drawn = await drawSignedIn();

    await userEvent.press(drawn.getByRole('button', { name: 'Open Arrival' }));
    await userEvent.press(drawn.getByRole('button', { name: 'Play the film' }));

    expect(await drawn.findByText(`Playing ${mockArrival.id} from 0`)).toBeTruthy();
    expect(drawn.queryByRole('button', { name: 'Open what is playing' })).toBeNull();
    expect(mockMusic.pause).toHaveBeenCalled();
    expect(mockBook.pause).toHaveBeenCalled();

    await userEvent.press(drawn.getByRole('button', { name: 'Stop playing' }));

    expect(drawn.getByText(`Film ${mockArrival.id}`)).toBeTruthy();
  });

  it('lights the front page with the title its top is showing', async () => {
    const drawn = await drawSignedIn();

    expect(drawn.getByText('Lit by nothing')).toBeTruthy();

    await userEvent.press(drawn.getByRole('button', { name: 'Feature Arrival' }));

    expect(drawn.getByText(`Lit by /api/media/${mockArrival.id}/image/backdrop`)).toBeTruthy();
  });

  it('opens a page to ask for what the library lacks, and the library’s own page for what it has', async () => {
    const drawn = await drawSignedIn();

    await userEvent.press(drawn.getByRole('button', { name: 'Go to Search' }));
    await userEvent.press(drawn.getByRole('button', { name: 'Ask for Dune' }));

    expect(drawn.getByText('Ask for film 841')).toBeTruthy();

    await act(() => {
      pressMenu();
    });
    await userEvent.press(drawn.getByRole('button', { name: 'Ask for one we have' }));

    expect(drawn.getByText(`Film ${mockArrival.id}`)).toBeTruthy();
  });

  it('opens one of this viewer’s own requests to ask about, from the profile', async () => {
    const drawn = await drawSignedIn();

    await userEvent.press(drawn.getByRole('button', { name: 'Go to Account' }));
    await userEvent.press(drawn.getByRole('button', { name: 'Open my request' }));

    expect(drawn.getByText('Ask for film 438631')).toBeTruthy();
  });

  it('tells the profile it is out of sight while a page is open over it or another part is chosen', async () => {
    const drawn = await drawSignedIn();

    await userEvent.press(drawn.getByRole('button', { name: 'Go to Account' }));

    expect(drawn.getByText('Account, shown', { includeHiddenElements: true })).toBeTruthy();

    await userEvent.press(drawn.getByRole('button', { name: 'Open my request' }));

    expect(drawn.getByText('Account, hidden', { includeHiddenElements: true })).toBeTruthy();

    await act(() => {
      pressMenu();
    });

    expect(drawn.getByText('Account, shown', { includeHiddenElements: true })).toBeTruthy();

    await userEvent.press(drawn.getByRole('button', { name: 'Go to Films' }));

    expect(drawn.getByText('Account, hidden', { includeHiddenElements: true })).toBeTruthy();
  });

  it('opens the whole watch history from the profile, playing and opening what is chosen in it', async () => {
    const drawn = await drawSignedIn();

    await userEvent.press(drawn.getByRole('button', { name: 'Go to Account' }));
    await userEvent.press(drawn.getByRole('button', { name: 'Whole history' }));

    expect(drawn.getByText('Watch history')).toBeTruthy();

    await userEvent.press(drawn.getByRole('button', { name: 'Open Arrival from history' }));

    expect(drawn.getByText(`Film ${mockArrival.id}`)).toBeTruthy();

    await act(() => {
      pressMenu();
    });
    await userEvent.press(drawn.getByRole('button', { name: 'Resume Arrival from history' }));

    expect(await drawn.findByText(`Playing ${mockArrival.id} from 90`)).toBeTruthy();
  });

  it('hands moving to another server up from the profile', async () => {
    const onChangeServer = jest.fn();
    const drawn = await drawSignedIn(aCache(), { onChangeServer });

    await userEvent.press(drawn.getByRole('button', { name: 'Go to Account' }));
    await userEvent.press(drawn.getByRole('button', { name: 'Change server' }));

    expect(onChangeServer).toHaveBeenCalledTimes(1);
  });

  it('plays a film sent from another device straight away, saying which', async () => {
    const drawn = await drawSignedIn();

    await act(() => {
      emitPresenceEvent({
        kind: 'video',
        command: {
          kind: 'play',
          mediaId: mockArrival.id,
          startSeconds: 42.7,
          subtitleLanguage: null,
          audioLanguage: null,
        },
        fromClientId: 'phone',
        fromLabel: 'Phone',
      });
    });

    expect(drawn.getByText(`Playing ${mockArrival.id} from 42, started from Phone`)).toBeTruthy();
  });

  it('plays the next episode in the soundtrack language the one sent was heard in', async () => {
    const drawn = await drawSignedIn();

    await act(() => {
      emitPresenceEvent({
        kind: 'video',
        command: {
          kind: 'play',
          mediaId: mockArrival.id,
          startSeconds: 42,
          subtitleLanguage: null,
          audioLanguage: 'fra',
        },
        fromClientId: 'phone',
        fromLabel: 'Phone',
      });
    });

    expect(
      drawn.getByText(`Playing ${mockArrival.id} from 42, started from Phone, heard in fra`),
    ).toBeTruthy();

    await userEvent.press(drawn.getByRole('button', { name: 'Play the next episode' }));

    expect(await drawn.findByText('Playing the-next-episode from 0, heard in fra')).toBeTruthy();
  });

  it('opens a title chosen on the television’s top shelf', async () => {
    jest.spyOn(Linking, 'getInitialURL').mockResolvedValue(`valence://open/film/${mockArrival.id}`);

    const drawn = await drawSignedIn();

    expect(await drawn.findByText(`Film ${mockArrival.id}`)).toBeTruthy();
  });

  it('opens a programme from the top shelf by its episode', async () => {
    const cache = aCache();

    cache.setQueryData(
      libraryQueries.detail(mockEpisode.id).queryKey,
      MediaDetailSchema.parse({
        id: mockEpisode.id,
        libraryId: LIBRARY,
        title: 'Half Loop',
        container: 'mkv',
        durationSeconds: 3300,
        videoCodec: 'h264',
        videoRange: 'SDR',
        width: 1920,
        height: 1080,
        bitrateKbps: 8000,
        audioStreams: [{ index: 1, codec: 'aac', channels: 2, isAtmos: false }],
        subtitleStreams: [],
        addedAt: '2026-09-19T00:00:00.000Z',
        metadata: {
          hasPoster: false,
          hasBackdrop: false,
          hasLogo: false,
          seriesTitle: 'Severance',
        },
      }),
    );
    jest.spyOn(Linking, 'getInitialURL').mockResolvedValue(`valence://open/show/${mockEpisode.id}`);

    const drawn = await drawSignedIn(cache);

    expect(await drawn.findByText(`Show severance in ${LIBRARY}`)).toBeTruthy();
  });

  it('opens what is playing from its chip', async () => {
    const drawn = await drawSignedIn();

    await userEvent.press(drawn.getByRole('button', { name: 'Open what is playing' }));

    expect(drawn.getByText('Now playing')).toBeTruthy();
  });

  it('holds the socket open only while somebody is signed in, so the next is heard as themselves', async () => {
    mockAllowTheSocket.mockClear();
    const drawn = await drawSignedIn();

    expect(mockAllowTheSocket).toHaveBeenLastCalledWith(true);

    await drawn.unmount();

    expect(mockAllowTheSocket).toHaveBeenLastCalledWith(false);
  });

  it('stops the music and the book as somebody leaves', async () => {
    const drawn = await drawSignedIn();

    await drawn.unmount();

    expect(mockMusic.leave).toHaveBeenCalled();
    expect(mockBook.close).toHaveBeenCalled();
  });

  it('offers books only where there is an audiobook to listen to', async () => {
    const without = await drawSignedIn(aCache());

    expect(without.getByText('Bar')).toBeTruthy();

    await without.unmount();

    const drawn = await drawSignedIn(aCache({ withBooks: true }));

    expect(drawn.getByText('Bar and books')).toBeTruthy();
  });

  it('opens a book’s page from the books part, then the player, going back with Menu', async () => {
    const drawn = await drawSignedIn(aCache({ withBooks: true }));

    await userEvent.press(drawn.getByRole('button', { name: 'Go to Books' }));
    await userEvent.press(drawn.getByRole('button', { name: 'Open Red Rising' }));
    await userEvent.press(drawn.getByRole('button', { name: 'Listen' }));

    expect(drawn.getByText('Listening')).toBeTruthy();

    await act(() => {
      pressMenu();
    });

    expect(drawn.getByText(`Book ${mockRedRising.id}`)).toBeTruthy();
  });

  it('opens the book playing from its chip, where a book is the one heard', async () => {
    mockHeard.now = 'book';

    const drawn = await drawSignedIn(aCache({ withBooks: true }));

    await userEvent.press(drawn.getByRole('button', { name: 'Open what is playing' }));

    expect(drawn.getByText('Listening')).toBeTruthy();
    expect(drawn.queryByText('Now playing')).toBeNull();
  });

  describe('screen time', () => {
    it('covers everything once it is up, leaving the film and pausing what is heard', async () => {
      const cache = aCache();
      const drawn = await drawSignedIn(cache);

      await userEvent.press(drawn.getByRole('button', { name: 'Open Arrival' }));
      await userEvent.press(drawn.getByRole('button', { name: 'Play the film' }));

      expect(await drawn.findByText(`Playing ${mockArrival.id} from 0`)).toBeTruthy();

      mockMusic.pause.mockClear();
      mockBook.pause.mockClear();

      await act(() => {
        cache.setQueryData(screenTimeQueries.mine().queryKey, {
          ...COUNTING,
          state: 'up',
          usedSeconds: 3600,
          leftSeconds: 0,
        });
      });

      expect(await drawn.findByText('That’s it for today')).toBeTruthy();
      expect(drawn.getByRole('button', { name: 'Switch profile' })).toBeTruthy();
      expect(drawn.queryByText(`Playing ${mockArrival.id} from 0`)).toBeNull();
      expect(mockMusic.pause).toHaveBeenCalled();
      expect(mockBook.pause).toHaveBeenCalled();
    });

    it('leaves any party, so no host starts the music again beneath it', async () => {
      const cache = aCache();

      cache.setQueryData(screenTimeQueries.mine().queryKey, COUNTING);

      const drawn = await drawSignedIn(cache);

      expect(mockLeaveTheParty).not.toHaveBeenCalled();

      await act(() => {
        cache.setQueryData(screenTimeQueries.mine().queryKey, UP);
      });

      expect(await drawn.findByText('That’s it for today')).toBeTruthy();
      expect(mockLeaveTheParty).toHaveBeenCalled();
    });

    it('says nothing more of the last five minutes once more time is given', async () => {
      const cache = aCache();

      cache.setQueryData(screenTimeQueries.mine().queryKey, COUNTING);

      const drawn = await drawSignedIn(cache);

      await act(() => {
        cache.setQueryData(screenTimeQueries.mine().queryKey, {
          ...COUNTING,
          usedSeconds: 3360,
          leftSeconds: 240,
        });
      });

      expect(await drawn.findByText('Five minutes of screen time left')).toBeTruthy();

      await act(() => {
        cache.setQueryData(screenTimeQueries.mine().queryKey, UP);
      });

      expect(await drawn.findByText('That’s it for today')).toBeTruthy();

      await act(() => {
        cache.setQueryData(screenTimeQueries.mine().queryKey, {
          ...COUNTING,
          allowanceSeconds: 7200,
          leftSeconds: 4200,
        });
      });

      await waitFor(() => {
        expect(drawn.queryByText('That’s it for today')).toBeNull();
      });
      expect(drawn.queryByText('Five minutes of screen time left')).toBeNull();
    });

    it('closes every page open beneath it and builds the parts afresh', async () => {
      const cache = aCache();
      const drawn = await drawSignedIn(cache);

      await userEvent.press(drawn.getByRole('button', { name: 'Go to Films' }));
      await userEvent.press(drawn.getByRole('button', { name: 'Open Arrival' }));

      expect(drawn.getByText(`Film ${mockArrival.id}`)).toBeTruthy();

      mockCatalogueBuilt.mockClear();

      await act(() => {
        cache.setQueryData(screenTimeQueries.mine().queryKey, UP);
      });

      expect(await drawn.findByText('That’s it for today')).toBeTruthy();
      expect(drawn.queryByText(`Film ${mockArrival.id}`)).toBeNull();
      expect(mockCatalogueBuilt).toHaveBeenCalledWith('films');
    });

    it('hands the remote back to the bar, on the part showing, once more time is given', async () => {
      const cache = aCache();

      cache.setQueryData(screenTimeQueries.mine().queryKey, COUNTING);

      const drawn = await drawSignedIn(cache);

      await userEvent.press(drawn.getByRole('button', { name: 'Go to Films' }));
      mockHomeTab.requestTVFocus.mockClear();
      mockFilmsTab.requestTVFocus.mockClear();

      await act(() => {
        cache.setQueryData(screenTimeQueries.mine().queryKey, UP);
      });

      expect(await drawn.findByText('That’s it for today')).toBeTruthy();
      expect(mockFilmsTab.requestTVFocus).not.toHaveBeenCalled();

      await act(() => {
        cache.setQueryData(screenTimeQueries.mine().queryKey, COUNTING);
      });

      await waitFor(() => {
        expect(drawn.queryByText('That’s it for today')).toBeNull();
      });
      expect(mockFilmsTab.requestTVFocus).toHaveBeenCalledTimes(1);
      expect(mockHomeTab.requestTVFocus).not.toHaveBeenCalled();
    });

    it('covers nothing while there is time left', async () => {
      const cache = aCache();

      cache.setQueryData(screenTimeQueries.mine().queryKey, COUNTING);

      const drawn = await drawSignedIn(cache);

      expect(drawn.queryByText('That’s it for today')).toBeNull();
      expect(drawn.queryByText('Five minutes of screen time left')).toBeNull();
    });

    it('says so in the corner as the last five minutes begin', async () => {
      const cache = aCache();

      cache.setQueryData(screenTimeQueries.mine().queryKey, COUNTING);

      const drawn = await drawSignedIn(cache);

      await act(() => {
        cache.setQueryData(screenTimeQueries.mine().queryKey, {
          ...COUNTING,
          usedSeconds: 3360,
          leftSeconds: 240,
        });
      });

      expect(await drawn.findByText('Five minutes of screen time left')).toBeTruthy();
    });
  });
  describe('an invitation into a party', () => {
    const INVITATION: Notification = {
      id: '00000000-0000-4000-8000-0000000000e1',
      event: 'party.invited',
      title: { code: null, message: 'Dan asked you to watch along', values: {} },
      body: { code: null, message: 'Arrival', values: {} },
      link: `/watch/${mockArrival.id}?party=a-party`,
      picture: null,
      createdAt: '2026-12-16T00:00:00.000Z',
      readAt: null,
    };

    it('is shown to a profile that may join parties', async () => {
      mockArrivals.arrival = INVITATION;

      const drawn = await drawSignedIn();

      expect(drawn.getByText('Dan asked you to watch along')).toBeTruthy();
      expect(mockArrivals.dismiss).not.toHaveBeenCalled();
    });

    it('is put away unseen for a profile the owner keeps out of parties', async () => {
      mockArrivals.arrival = INVITATION;

      const cache = aCache();

      cache.setQueryData(
        profileQueries.watching().queryKey,
        aViewerProfile({ mayJoinParties: false }),
      );

      const drawn = await drawSignedIn(cache);

      expect(drawn.queryByText('Dan asked you to watch along')).toBeNull();
      expect(mockArrivals.dismiss).toHaveBeenCalled();
    });
  });
});
