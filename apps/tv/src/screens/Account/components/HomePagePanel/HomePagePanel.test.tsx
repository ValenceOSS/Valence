import { act, render, userEvent, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Alert, BackHandler, TVEventControl } from 'react-native';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { useHomePreferences } from '@ValenceClient/home/useHomePreferences';
import { useProfileChange } from '@ValenceClient/profiles/useProfileChange';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { aLibrary } from '@ValenceClient/testing/aLibrary';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';
import { HomePagePanel } from '@ValenceTv/screens/Account/components/HomePagePanel/HomePagePanel';
import type { Library } from '@ValenceContracts/schemas/Library';
import type { ProfileChange } from '@ValenceClient/profiles/ProfileChange';
import type {
  HomePreferences,
  HomePreferencesChange,
} from '@ValenceContracts/schemas/HomePreferences';

jest.mock('@ValenceClient/about/useServerHas');

jest.mock('@ValenceClient/home/useHomePreferences');

jest.mock('@ValenceClient/profiles/useProfileChange', () => ({ useProfileChange: jest.fn() }));

jest.mock('@ValenceClient/linking/useOriginOf', () => ({
  useOriginOf: () => (libraryId: string) =>
    libraryId === '00000000-0000-4000-8000-0000000000f3'
      ? {
          id: '00000000-0000-4000-8000-000000000009',
          name: 'Cabin',
          colour: '#1a2b6d',
          isReachable: true,
          takesRequests: false,
          initial: 'C',
          label: 'From Cabin',
        }
      : null,
}));

const FILMS = '00000000-0000-4000-8000-0000000000a1';

const SHOWS = '00000000-0000-4000-8000-0000000000a2';

const THEIRS = '00000000-0000-4000-8000-0000000000f3';

const mockAsked = jest.fn<undefined, [HomePreferencesChange]>();

const mockChangeProfile = jest.fn<Promise<boolean>, [ProfileChange]>();

const mockReadAgain = jest.fn();

const pressed: { back: Parameters<typeof BackHandler.addEventListener>[1] | null } = {
  back: null,
};

/**
 * Presses the remote's Menu button.
 */
const pressMenu = async () => {
  await act(async () => {
    pressed.back?.({ type: 'hardwareBackPress', timeStamp: 0 });
    await Promise.resolve();
  });
};

/**
 * Draws the panel in a cache that already holds the libraries, two genres and the profile watching,
 * with the profile keeping off what is given and the server keeping a change or not.
 *
 * @param kept - What the profile keeps off its home page, or nothing where it could not be read.
 * @param options - The libraries, whether the server keeps a change, and what closing tells.
 * @returns What was drawn.
 */
const drawFor = (
  kept: HomePreferences | null,
  {
    libraries = [
      aLibrary({ id: FILMS, name: 'Films' }),
      aLibrary({ id: SHOWS, name: 'Shows', kind: 'shows' }),
    ],
    isKept = true,
    onClose = jest.fn(),
  }: { libraries?: Library[]; isKept?: boolean; onClose?: () => void } = {},
) => {
  const cache = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });

  cache.setQueryData(libraryQueries.all().queryKey, libraries);
  cache.setQueryData(libraryQueries.facets().queryKey, {
    genres: ['Drama', 'Comedy'],
    decades: [],
    maxRating: 0,
    audioLanguages: [],
    audioCodecs: [],
    audioChannels: [],
    occasions: [],
  });
  cache.setQueryData(
    profileQueries.watching().queryKey,
    aViewerProfile({ showsSeasonalRows: true }),
  );
  jest.mocked(useHomePreferences).mockReturnValue({
    preferences: kept,
    isUnreadable: kept === null,
    readAgain: mockReadAgain,
    change: jest.fn(
      (asked: HomePreferencesChange | ((was: HomePreferences) => HomePreferencesChange)) => {
        if (kept !== null) {
          mockAsked(typeof asked === 'function' ? asked(kept) : asked);
        }

        return Promise.resolve(isKept);
      },
    ),
  });
  mockChangeProfile.mockResolvedValue(isKept);

  return render(
    <QueryClientProvider client={cache}>
      <HomePagePanel onClose={onClose} />
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  jest.mocked(useServerHas).mockReturnValue(true);
  jest.mocked(useProfileChange).mockReturnValue(mockChangeProfile);
  mockAsked.mockReset();
  mockChangeProfile.mockReset();
  mockReadAgain.mockReset();
  jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  pressed.back = null;
  jest.spyOn(TVEventControl, 'enableTVMenuKey').mockImplementation(() => undefined);
  jest.spyOn(TVEventControl, 'disableTVMenuKey').mockImplementation(() => undefined);
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_type, handler) => {
    pressed.back = handler;

    return { remove: () => undefined };
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('HomePagePanel', () => {
  it('says how many libraries show, how many genres are kept off and whether seasonal rows show', async () => {
    const drawn = await drawFor({
      leftOutLibraryIds: [SHOWS],
      leftOutGenres: ['Drama', 'Anime'],
      leftOutSections: [],
    });

    expect(drawn.getByText('Home page')).toBeOnTheScreen();
    expect(drawn.getByRole('button', { name: 'Libraries, 1 of 2' })).toHaveProp(
      'hasTVPreferredFocus',
      true,
    );
    expect(drawn.getByRole('button', { name: 'Genres to leave off, 2' })).toBeOnTheScreen();
    expect(drawn.getByRole('button', { name: 'Seasonal rows, On' })).toBeOnTheScreen();
  });

  it('says every library shows and no genre is kept off until the profile chooses', async () => {
    const drawn = await drawFor({ leftOutLibraryIds: [], leftOutGenres: [], leftOutSections: [] });

    expect(drawn.getByRole('button', { name: 'Libraries, All' })).toBeOnTheScreen();
    expect(drawn.getByRole('button', { name: 'Genres to leave off, None' })).toBeOnTheScreen();
  });

  it('takes a library off the home page and puts one back, then goes back with the remote on it', async () => {
    const drawn = await drawFor({
      leftOutLibraryIds: [SHOWS],
      leftOutGenres: [],
      leftOutSections: [],
    });

    await userEvent.press(drawn.getByRole('button', { name: 'Libraries, 1 of 2' }));

    expect(drawn.getByRole('button', { name: 'Films' })).toHaveProp('hasTVPreferredFocus', true);

    await userEvent.press(drawn.getByRole('button', { name: 'Films' }));

    expect(mockAsked).toHaveBeenLastCalledWith({ leftOutLibraryIds: [SHOWS, FILMS] });

    await userEvent.press(drawn.getByRole('button', { name: 'Shows' }));

    expect(mockAsked).toHaveBeenLastCalledWith({ leftOutLibraryIds: [] });

    await pressMenu();

    expect(drawn.getByRole('button', { name: 'Libraries, 1 of 2' })).toHaveProp(
      'hasTVPreferredFocus',
      true,
    );
  });

  it('says which server each library comes from where any comes from another', async () => {
    const drawn = await drawFor(
      { leftOutLibraryIds: [], leftOutGenres: [], leftOutSections: [] },
      {
        libraries: [
          aLibrary({ id: FILMS, name: 'Films' }),
          aLibrary({
            id: THEIRS,
            name: 'Their films',
            linkedServerId: '00000000-0000-4000-8000-000000000009',
          }),
        ],
      },
    );

    await userEvent.press(drawn.getByRole('button', { name: 'Libraries, All' }));

    expect(drawn.getByRole('button', { name: 'Films, This server' })).toBeOnTheScreen();
    expect(drawn.getByRole('button', { name: 'Their films, Cabin' })).toBeOnTheScreen();
  });

  it('lists every genre, those kept off as well, and keeps one off or puts it back', async () => {
    const drawn = await drawFor({
      leftOutLibraryIds: [],
      leftOutGenres: ['Anime'],
      leftOutSections: [],
    });

    await userEvent.press(drawn.getByRole('button', { name: 'Genres to leave off, 1' }));

    expect(drawn.getByRole('button', { name: 'Anime' })).toBeOnTheScreen();

    await userEvent.press(drawn.getByRole('button', { name: 'Drama' }));

    expect(mockAsked).toHaveBeenLastCalledWith({ leftOutGenres: ['Anime', 'Drama'] });

    await userEvent.press(drawn.getByRole('button', { name: 'Anime' }));

    expect(mockAsked).toHaveBeenLastCalledWith({ leftOutGenres: [] });
  });

  it('turns seasonal rows off at once', async () => {
    const drawn = await drawFor({ leftOutLibraryIds: [], leftOutGenres: [], leftOutSections: [] });

    await userEvent.press(drawn.getByRole('button', { name: 'Seasonal rows, On' }));

    expect(mockChangeProfile).toHaveBeenCalledWith({ showsSeasonalRows: false });
  });

  it('says so where the server would not keep a change', async () => {
    const drawn = await drawFor(
      { leftOutLibraryIds: [], leftOutGenres: [], leftOutSections: [] },
      { isKept: false },
    );

    await userEvent.press(drawn.getByRole('button', { name: 'Genres to leave off, None' }));
    await userEvent.press(drawn.getByRole('button', { name: 'Comedy' }));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Home page',
        'Couldn’t save your home page settings. Try again.',
      );
    });
  });

  it('offers to read again where what is kept off could not be read', async () => {
    const drawn = await drawFor(null);

    await userEvent.press(drawn.getByRole('button', { name: 'Couldn’t load that., Try again' }));

    expect(mockReadAgain).toHaveBeenCalled();
    expect(drawn.queryByRole('button', { name: /Libraries/u })).toBeNull();
  });

  it('offers only seasonal rows on a server too old to keep libraries and genres', async () => {
    jest.mocked(useServerHas).mockImplementation((feature) => feature === 'library.seasonalFilms');
    const drawn = await drawFor({ leftOutLibraryIds: [], leftOutGenres: [], leftOutSections: [] });

    expect(drawn.queryByRole('button', { name: /Libraries/u })).toBeNull();
    expect(drawn.getByRole('button', { name: 'Seasonal rows, On' })).toBeOnTheScreen();
  });

  it('goes back a step with Menu, then closes, as its close button does', async () => {
    const onClose = jest.fn();
    const drawn = await drawFor(
      { leftOutLibraryIds: [], leftOutGenres: [], leftOutSections: [] },
      { onClose },
    );

    await userEvent.press(drawn.getByRole('button', { name: 'Genres to leave off, None' }));
    await pressMenu();

    expect(onClose).not.toHaveBeenCalled();

    await pressMenu();

    expect(onClose).toHaveBeenCalledTimes(1);

    await userEvent.press(drawn.getByRole('button', { name: 'Close' }));

    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(HomePagePanel.displayName).toBe('HomePagePanel');
  });
});
