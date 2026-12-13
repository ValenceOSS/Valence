import { render, userEvent, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Alert } from 'react-native';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { useHomePreferences } from '@ValenceClient/home/useHomePreferences';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { aLibrary } from '@ValenceClient/testing/aLibrary';
import { HomePagePanel } from '@ValenceTv/screens/Account/components/HomePagePanel/HomePagePanel';
import type { Library } from '@ValenceContracts/schemas/Library';
import type {
  HomePreferences,
  HomePreferencesChange,
} from '@ValenceContracts/schemas/HomePreferences';

jest.mock('@ValenceClient/about/useServerHas');

jest.mock('@ValenceClient/home/useHomePreferences');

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

/**
 * Draws one list of the panel in a cache that already holds the libraries and two genres, with the
 * profile keeping off what is given and the server keeping a change or not.
 *
 * @param list - Which list.
 * @param kept - What the profile keeps off its home page.
 * @param options - The libraries, whether the server keeps a change, and what closing tells.
 * @returns What was drawn.
 */
const drawFor = (
  list: 'libraries' | 'genres',
  kept: HomePreferences,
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
  jest.mocked(useHomePreferences).mockReturnValue({
    preferences: kept,
    isUnreadable: false,
    readAgain: jest.fn(),
    change: jest.fn(
      (asked: HomePreferencesChange | ((was: HomePreferences) => HomePreferencesChange)) => {
        mockAsked(typeof asked === 'function' ? asked(kept) : asked);

        return Promise.resolve(isKept);
      },
    ),
  });

  return render(
    <QueryClientProvider client={cache}>
      <HomePagePanel list={list} onClose={onClose} />
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  jest.mocked(useServerHas).mockReturnValue(true);
  mockAsked.mockReset();
  jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('HomePagePanel', () => {
  it('lists the home libraries, starting the remote at the top', async () => {
    const drawn = await drawFor('libraries', { leftOutLibraryIds: [SHOWS], leftOutGenres: [] });

    expect(drawn.getByText('Libraries')).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Films' })).toHaveProp('hasTVPreferredFocus', true);
    expect(drawn.getByRole('button', { name: 'Shows' })).toBeTruthy();
  });

  it('takes a library off the home page and puts one back', async () => {
    const drawn = await drawFor('libraries', { leftOutLibraryIds: [SHOWS], leftOutGenres: [] });

    await userEvent.press(drawn.getByRole('button', { name: 'Films' }));

    expect(mockAsked).toHaveBeenLastCalledWith({ leftOutLibraryIds: [SHOWS, FILMS] });

    await userEvent.press(drawn.getByRole('button', { name: 'Shows' }));

    expect(mockAsked).toHaveBeenLastCalledWith({ leftOutLibraryIds: [] });
  });

  it('says which server each library comes from where any comes from another', async () => {
    const drawn = await drawFor(
      'libraries',
      { leftOutLibraryIds: [], leftOutGenres: [] },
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

    expect(drawn.getByRole('button', { name: 'Films, This server' })).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Their films, Cabin' })).toBeTruthy();
  });

  it('lists every genre, those kept off as well, and keeps one off or puts it back', async () => {
    const drawn = await drawFor('genres', { leftOutLibraryIds: [], leftOutGenres: ['Anime'] });

    expect(drawn.getByText('Genres to leave off')).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Anime' })).toBeTruthy();

    await userEvent.press(drawn.getByRole('button', { name: 'Drama' }));

    expect(mockAsked).toHaveBeenLastCalledWith({ leftOutGenres: ['Anime', 'Drama'] });

    await userEvent.press(drawn.getByRole('button', { name: 'Anime' }));

    expect(mockAsked).toHaveBeenLastCalledWith({ leftOutGenres: [] });
  });

  it('says so where the server would not keep a change', async () => {
    const drawn = await drawFor(
      'genres',
      { leftOutLibraryIds: [], leftOutGenres: [] },
      { isKept: false },
    );

    await userEvent.press(drawn.getByRole('button', { name: 'Comedy' }));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Home page',
        'Couldn’t save your home page settings. Try again.',
      );
    });
  });

  it('closes with its close button', async () => {
    const onClose = jest.fn();
    const drawn = await drawFor(
      'genres',
      { leftOutLibraryIds: [], leftOutGenres: [] },
      { onClose },
    );

    await userEvent.press(drawn.getByRole('button', { name: 'Close' }));

    expect(onClose).toHaveBeenCalled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(HomePagePanel.displayName).toBe('HomePagePanel');
  });
});
