import { NO_PROFILE_CONTROLS } from '@ValenceContracts/constants/NO_PROFILE_CONTROLS';
import { viewingQueries } from '@ValenceClient/query/viewingQueries';
import { act, render, userEvent, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { aboutQueries } from '@ValenceClient/query/aboutQueries';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { sessionQueries } from '@ValenceClient/query/sessionQueries';
import { pluginQueries } from '@ValenceClient/query/pluginQueries';
import { homeQueries } from '@ValenceClient/query/homeQueries';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { aLibrary } from '@ValenceClient/testing/aLibrary';
import { somePluginContributions } from '@ValenceClient/testing/somePluginContributions';
import { signOutHere } from '@ValenceTv/session/signOutHere';
import { Account } from '@ValenceTv/screens/Account/Account';
import { Alert } from 'react-native';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { DEFAULT_DISCORD_PRESENCE } from '@ValenceContracts/schemas/DiscordPresence';
import { PLUS_JAKARTA_SANS_AS_STORED } from '@ValenceContracts/schemas/LetterFont';

const mockFetchSession = jest.fn(() => new Promise<null>(() => undefined));

jest.mock('@ValenceClient/linking/useHasLinkedServers', () => ({
  useHasLinkedServers: jest.fn(() => true),
}));

jest.mock('@ValenceClient/session/auth', () => ({
  fetchSession: () => mockFetchSession(),
}));

const mockToTheDesktop = jest.fn();

const mockFocused = jest.fn<void, [string | undefined]>();

jest.mock('@ValenceTv/navigation/giveFocusTo', () => ({
  giveFocusTo: (view: { props?: { accessibilityLabel?: string } } | null | undefined) => {
    mockFocused(view?.props?.accessibilityLabel);
  },
}));

jest.mock('@ValenceTv/platform/toTheDesktopLayout', () => ({
  toTheDesktopLayout: () => mockToTheDesktop,
}));

jest.mock('@ValenceTv/session/signOutHere', () => ({
  signOutHere: jest.fn(() => Promise.resolve()),
}));

const USER = {
  id: 'me',
  name: 'Marques',
  email: 'marques@example.com',
  emailVerified: true,
};

const JO: ViewerProfile = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Jo',
  colour: '#3a8ee8',
  avatar: { kind: 'initial', font: PLUS_JAKARTA_SANS_AS_STORED },
  askStillWatchingAfter: 4,
  showsWhatIamWatching: false,
  discordPresence: DEFAULT_DISCORD_PRESENCE,
  prefersBestCopy: false,
  showsSeasonalRows: true,
  skipsIntros: false,
  language: null,
  isOwner: true,
  hasPin: false,
  ...NO_PROFILE_CONTROLS,
  mayRequest: true,
  createdAt: '2026-09-19T00:00:00.000Z',
  updatedAt: '2026-09-19T00:00:00.000Z',
};

const KEPT_FROM_SETTINGS: ViewerProfile = { ...JO, mayChangeSettings: false };

const aCache = ({
  mayRequest,
  isDemo = false,
}: {
  mayRequest: boolean;
  isDemo?: boolean;
}): QueryClient => {
  const cache = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });

  cache.setQueryData(profileQueries.watching().queryKey, JO);
  cache.setQueryData(aboutQueries.server().queryKey, { commit: 'abc123', features: [] });
  cache.setQueryData(requestsQueries.availability().queryKey, {
    isEnabled: mayRequest,
    kinds: ['film', 'series', 'artist', 'album', 'book'],
  });
  cache.setQueryData(sessionQueries.permissions().queryKey, {
    permissions: ['requests.ask'],
    isAdministrator: false,
    isDemo,
  });
  cache.setQueryData(requestsQueries.mediaRequests().queryKey, []);
  cache.setQueryData(sessionQueries.who().queryKey, USER);

  return cache;
};

const drawAccount = (
  cache: QueryClient,
  told: {
    onChangeServer?: () => void;
    onRequests?: () => void;
    onCalendar?: () => void;
    onMood?: (path: string | null) => void;
  } = {},
) =>
  render(
    <QueryClientProvider client={cache}>
      <Account
        user={USER}
        onChangeServer={told.onChangeServer ?? jest.fn()}
        onRequests={told.onRequests ?? jest.fn()}
        onCalendar={told.onCalendar ?? jest.fn()}
        onOpenRequest={jest.fn()}
        onOpenNamed={jest.fn()}
        upTo={null}
        onMood={told.onMood ?? jest.fn()}
      />
    </QueryClientProvider>,
  );

beforeEach(() => {
  jest.spyOn(global, 'fetch').mockImplementation(() => new Promise(() => undefined));
  mockFetchSession.mockImplementation(() => new Promise<null>(() => undefined));
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('Account', () => {
  it('is lit by what was last watched, the programme’s own picture for an episode', async () => {
    const cache = aCache({ mayRequest: true });
    const onMood = jest.fn();

    cache.setQueryData(viewingQueries.history().queryKey, {
      pages: [
        [
          {
            id: 'v1',
            mediaItemId: 'episode-1',
            title: 'Half Loop',
            seriesTitle: 'Severance',
            seriesId: 'series-1',
            seasonNumber: null,
            episodeNumber: null,
            startedAt: new Date().toISOString(),
            lastWatchedAt: new Date().toISOString(),
            secondsWatched: 600,
            isFinished: false,
          },
        ],
      ],
      pageParams: [0],
    });

    await drawAccount(cache, { onMood });

    expect(onMood).toHaveBeenLastCalledWith(
      '/api/media/episode-1/image/backdrop?of=title&size=medium',
    );
  });

  it('is left on the plain ground where nothing has been watched', async () => {
    const onMood = jest.fn();

    await drawAccount(aCache({ mayRequest: true }), { onMood });

    expect(onMood).toHaveBeenLastCalledWith(null);
  });

  it('names who is watching, where, and which build this is', async () => {
    const drawn = await drawAccount(aCache({ mayRequest: false }));

    expect(drawn.getByText('Jo')).toBeTruthy();
    expect(drawn.getByText('Watching on this server')).toBeTruthy();
    expect(drawn.getByText(/Server abc123/)).toBeTruthy();
  });

  it('tells whoever is on a shared demo account that it is one', async () => {
    const demo = await drawAccount(aCache({ mayRequest: false, isDemo: true }));

    expect(
      demo.getByText(
        'This is a shared demo account. Some settings are switched off, and anything you change is reset regularly.',
      ),
    ).toBeTruthy();

    const other = await drawAccount(aCache({ mayRequest: false }));

    expect(other.queryByText(/shared demo account/)).toBeNull();
  });

  it('offers every request only to somebody who may ask for things', async () => {
    const may = await drawAccount(aCache({ mayRequest: true }));

    expect(may.getByRole('button', { name: 'All requests' })).toBeTruthy();

    const mayNot = await drawAccount(aCache({ mayRequest: false }));

    expect(mayNot.queryByRole('button', { name: 'All requests' })).toBeNull();
  });

  it('offers the release calendar only to somebody who may ask for things', async () => {
    const may = await drawAccount(aCache({ mayRequest: true }));

    expect(may.getByRole('button', { name: 'Calendar' })).toBeTruthy();

    const mayNot = await drawAccount(aCache({ mayRequest: false }));

    expect(mayNot.queryByRole('button', { name: 'Calendar' })).toBeNull();
  });

  it('says when somebody wants the release calendar', async () => {
    const onCalendar = jest.fn();
    const drawn = await drawAccount(aCache({ mayRequest: true }), { onCalendar });

    await userEvent.press(drawn.getByRole('button', { name: 'Calendar' }));

    expect(onCalendar).toHaveBeenCalledTimes(1);
  });

  it('says when somebody wants every request or another server', async () => {
    const onRequests = jest.fn();
    const onChangeServer = jest.fn();
    const drawn = await drawAccount(aCache({ mayRequest: true }), { onRequests, onChangeServer });

    await userEvent.press(drawn.getByRole('button', { name: 'All requests' }));
    await userEvent.press(drawn.getByRole('button', { name: 'Use a different server' }));

    expect(onRequests).toHaveBeenCalledTimes(1);
    expect(onChangeServer).toHaveBeenCalledTimes(1);
  });

  it('asks before moving to the desktop layout, starting on staying put', async () => {
    mockToTheDesktop.mockClear();

    const asked = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const drawn = await drawAccount(aCache({ mayRequest: false }));

    await userEvent.press(drawn.getByRole('button', { name: 'Use the desktop layout' }));

    const [title, , answers = []] = asked.mock.calls.at(-1) ?? [];

    expect(title).toBe('Switch to the desktop layout?');
    expect(answers[0]).toEqual(
      expect.objectContaining({ text: 'Stay on the TV layout', style: 'cancel' }),
    );
    expect(mockToTheDesktop).not.toHaveBeenCalled();

    answers[1]?.onPress?.();

    expect(mockToTheDesktop).toHaveBeenCalledTimes(1);
  });

  it('opens the home page’s libraries over the page where the server keeps them', async () => {
    const cache = aCache({ mayRequest: false });

    cache.setQueryData(aboutQueries.server().queryKey, {
      commit: 'abc123',
      features: ['home.leavesOut'],
    });
    cache.setQueryData(homeQueries.preferences().queryKey, {
      leftOutLibraryIds: [],
      leftOutGenres: [],
      leftOutSections: [],
    });
    cache.setQueryData(libraryQueries.all().queryKey, [aLibrary({ name: 'Films' })]);
    cache.setQueryData(libraryQueries.facets().queryKey, {
      genres: ['Drama'],
      decades: [],
      maxRating: 0,
      audioLanguages: [],
      audioCodecs: [],
      audioChannels: [],
      occasions: [],
    });
    const drawn = await drawAccount(cache);

    expect(drawn.queryByRole('button', { name: 'Films' })).toBeNull();

    await userEvent.press(drawn.getByRole('button', { name: 'Home page, Every library' }));
    await userEvent.press(drawn.getByRole('button', { name: 'Libraries, All' }));

    expect(drawn.getByRole('button', { name: 'Films' })).toBeTruthy();

    await userEvent.press(drawn.getByRole('button', { name: 'Close' }));

    expect(drawn.queryByRole('button', { name: 'Films' })).toBeNull();
    expect(mockFocused).toHaveBeenLastCalledWith('Home page, Every library');
  });

  it('heads the preferences, each opening its page over the page', async () => {
    const drawn = await drawAccount(aCache({ mayRequest: false }));

    expect(drawn.getByText('Preferences')).toBeTruthy();

    await userEvent.press(drawn.getByRole('button', { name: /^Playback/u }));

    expect(drawn.getByRole('button', { name: /^Prefer the best version/u })).toBeTruthy();
  });

  it('puts the remote back on the button that opened a page as it closes', async () => {
    mockFocused.mockClear();
    const drawn = await drawAccount(aCache({ mayRequest: false }));

    await userEvent.press(drawn.getByRole('button', { name: /^Appearance/u }));

    expect(drawn.getByRole('button', { name: 'English' })).toBeTruthy();
    expect(mockFocused).not.toHaveBeenCalled();

    await userEvent.press(drawn.getByRole('button', { name: 'Close' }));

    expect(drawn.queryByRole('button', { name: 'English' })).toBeNull();
    expect(mockFocused).toHaveBeenLastCalledWith(expect.stringMatching(/^Appearance/u));
  });

  it('offers no preferences to a profile the owner keeps from changing its settings', async () => {
    const cache = aCache({ mayRequest: false });

    cache.setQueryData(profileQueries.watching().queryKey, KEPT_FROM_SETTINGS);
    const drawn = await drawAccount(cache);

    expect(drawn.queryByText('Preferences')).toBeNull();
    expect(drawn.queryByRole('button', { name: /^Appearance/u })).toBeNull();
    expect(drawn.queryByRole('button', { name: /^Playback/u })).toBeNull();
    expect(drawn.getByRole('button', { name: 'Sign out' })).toBeTruthy();
  });

  it('closes a preference’s page once the owner keeps the profile from changing it', async () => {
    const cache = aCache({ mayRequest: false });
    const drawn = await drawAccount(cache);

    await userEvent.press(drawn.getByRole('button', { name: /^Appearance/u }));

    expect(drawn.getByRole('button', { name: 'English' })).toBeTruthy();

    await act(() => {
      cache.setQueryData(profileQueries.watching().queryKey, KEPT_FROM_SETTINGS);
    });

    await waitFor(() => {
      expect(drawn.queryByRole('button', { name: 'English' })).toBeNull();
    });
  });

  it('shows no setting twice', async () => {
    const drawn = await drawAccount(aCache({ mayRequest: false }));

    expect(drawn.queryByText('Skip intros automatically')).toBeNull();
    expect(drawn.queryByText('Language')).toBeNull();
  });

  it('offers no home page choice on a server too old to keep it', async () => {
    const drawn = await drawAccount(aCache({ mayRequest: false }));

    expect(drawn.queryByText('Home page')).toBeNull();
  });

  it('leaves the pages plugins add to an account to the web and the phone', async () => {
    const cache = aCache({ mayRequest: false });

    cache.setQueryData(pluginQueries.contributions().queryKey, somePluginContributions());
    const drawn = await drawAccount(cache);

    expect(drawn.queryByRole('button', { name: 'Anime tracking, AniList' })).toBeNull();
  });

  it('signs this television out and forgets what it knew, so the next account never sees it', async () => {
    const cache = aCache({ mayRequest: false });
    const forgetting = jest.spyOn(cache, 'removeQueries');
    const drawn = await drawAccount(cache);

    mockFetchSession.mockResolvedValue(null);
    jest.spyOn(global, 'fetch').mockResolvedValue(new Response(null, { status: 401 }));
    await userEvent.press(drawn.getByRole('button', { name: 'Sign out' }));

    expect(signOutHere).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(forgetting).toHaveBeenCalled();
    });
  });
});
