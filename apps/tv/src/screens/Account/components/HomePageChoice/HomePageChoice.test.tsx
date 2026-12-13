import { render, userEvent } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { useHomePreferences } from '@ValenceClient/home/useHomePreferences';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { aLibrary } from '@ValenceClient/testing/aLibrary';
import { HomePageChoice } from '@ValenceTv/screens/Account/components/HomePageChoice/HomePageChoice';
import type { HomePreferences } from '@ValenceContracts/schemas/HomePreferences';

jest.mock('@ValenceClient/about/useServerHas');

jest.mock('@ValenceClient/home/useHomePreferences');

const FILMS = '00000000-0000-4000-8000-0000000000a1';

const SHOWS = '00000000-0000-4000-8000-0000000000a2';

/**
 * Draws the choice in a cache that already holds two home libraries and two genres, with the
 * profile keeping off what is given.
 *
 * @param preferences - What the profile keeps off its home page.
 * @param told - What it tells when a list is wanted.
 * @returns What was drawn.
 */
const drawFor = (
  preferences: HomePreferences | null,
  told: { onLibraries?: () => void; onGenres?: () => void; isUnreadable?: boolean } = {},
) => {
  const cache = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });

  cache.setQueryData(libraryQueries.all().queryKey, [
    aLibrary({ id: FILMS, name: 'Films' }),
    aLibrary({ id: SHOWS, name: 'Shows', kind: 'shows' }),
  ]);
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
    preferences,
    isUnreadable: told.isUnreadable ?? false,
    readAgain: jest.fn(),
    change: jest.fn(() => Promise.resolve(true)),
  });

  return render(
    <QueryClientProvider client={cache}>
      <HomePageChoice
        onLibraries={told.onLibraries ?? jest.fn()}
        onGenres={told.onGenres ?? jest.fn()}
      />
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  jest.mocked(useServerHas).mockReturnValue(true);
});

describe('HomePageChoice', () => {
  it('says every library shows and no genre is kept off until the profile chooses', async () => {
    const drawn = await drawFor({ leftOutLibraryIds: [], leftOutGenres: [] });

    expect(drawn.getByText('Home page')).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Libraries, All' })).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Genres to leave off, None' })).toBeTruthy();
  });

  it('says how many libraries show and how many genres are kept off', async () => {
    const drawn = await drawFor({ leftOutLibraryIds: [SHOWS], leftOutGenres: ['Drama', 'Anime'] });

    expect(drawn.getByRole('button', { name: 'Libraries, 1 of 2' })).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Genres to leave off, 2' })).toBeTruthy();
  });

  it('opens the list of libraries or of genres', async () => {
    const onLibraries = jest.fn();
    const onGenres = jest.fn();
    const drawn = await drawFor(
      { leftOutLibraryIds: [], leftOutGenres: [] },
      { onLibraries, onGenres },
    );

    await userEvent.press(drawn.getByRole('button', { name: 'Libraries, All' }));

    expect(onLibraries).toHaveBeenCalled();

    await userEvent.press(drawn.getByRole('button', { name: 'Genres to leave off, None' }));

    expect(onGenres).toHaveBeenCalled();
  });

  it('offers nothing on a server too old to keep the choice', async () => {
    jest.mocked(useServerHas).mockReturnValue(false);
    const drawn = await drawFor(null);

    expect(drawn.toJSON()).toBeNull();
  });

  it('says so where what is kept off could not be read', async () => {
    const drawn = await drawFor(null, { isUnreadable: true });

    expect(drawn.getByText('Home page')).toBeOnTheScreen();
    expect(drawn.getByText('Couldn’t load that.')).toBeOnTheScreen();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(HomePageChoice.displayName).toBe('HomePageChoice');
  });
});
