import { Alert } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, userEvent } from '@testing-library/react-native';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import type { useHomePageChoices } from '@ValenceClient/home/useHomePageChoices';
import { linkingQueries } from '@ValenceClient/query/linkingQueries';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { aLibrary } from '@ValenceClient/testing/aLibrary';
import { aLinkedServerFace } from '@ValenceClient/testing/aLinkedServerFace';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';
import type { HomePreferences } from '@ValenceContracts/schemas/HomePreferences';
import { HomeChoicesPage } from '@ValenceTv/screens/Account/components/HomeChoicesPage/HomeChoicesPage';
import { layOutTheRoom } from '@ValenceTv/testing/layOutTheRoom';

type Choices = ReturnType<typeof useHomePageChoices>;

type Asked = Parameters<Choices['change']>[0];

const aChange = () => jest.fn<Promise<boolean>, [Asked]>(() => Promise.resolve(true));

const worked = (asked: Asked | undefined, was: HomePreferences) =>
  typeof asked === 'function' ? asked(was) : asked;

const mockFocused = jest.fn<void, [string | undefined]>();

const mockChangeProfile = jest.fn((_asked: object) => Promise.resolve(true));

const mockChoices: { now: Choices | null } = { now: null };

jest.mock('@ValenceTv/navigation/giveFocusTo', () => ({
  giveFocusTo: (view: { props?: { accessibilityLabel?: string } } | null | undefined) => {
    mockFocused(view?.props?.accessibilityLabel);
  },
}));

jest.mock('@ValenceClient/about/useServerHas', () => ({ useServerHas: jest.fn(() => true) }));

jest.mock('@ValenceClient/home/useHomePageChoices', () => ({
  useHomePageChoices: () => mockChoices.now,
}));

jest.mock('@ValenceClient/profiles/useProfileChange', () => ({
  useProfileChange: () => mockChangeProfile,
}));

jest.mock('@ValenceClient/linking/useOriginOf', () => ({
  useOriginOf: () => () => null,
}));

const FILMS = aLibrary({ id: '00000000-0000-4000-8000-0000000000a1', name: 'Films' });

const SHOWS = aLibrary({
  id: '00000000-0000-4000-8000-0000000000a2',
  name: 'Shows',
  kind: 'shows',
});

const CABIN = aLinkedServerFace({ id: '00000000-0000-4000-8000-0000000000c1', name: 'Cabin' });

const CABIN_FILMS = aLibrary({
  id: '00000000-0000-4000-8000-0000000000a3',
  name: 'Cabin films',
  linkedServerId: CABIN.id,
});

const KEEPS_ALL: HomePreferences = {
  leftOutLibraryIds: [],
  leftOutGenres: [],
  leftOutSections: [],
};

const choicesWith = (change: Partial<Choices> = {}): Choices => ({
  isOffered: true,
  preferences: KEEPS_ALL,
  isUnreadable: false,
  readAgain: jest.fn(),
  libraries: [FILMS, SHOWS],
  genres: ['Drama', 'Horror'],
  change: aChange(),
  ...change,
});

const aCache = (): QueryClient => {
  const cache = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });

  cache.setQueryData(profileQueries.watching().queryKey, aViewerProfile());
  cache.setQueryData(linkingQueries.faces().queryKey, [CABIN]);

  return cache;
};

const drawPage = (onTop: () => void = jest.fn(), onBelow: () => void = jest.fn()) =>
  render(
    <QueryClientProvider client={aCache()}>
      <HomeChoicesPage onTop={onTop} onBelow={onBelow} />
    </QueryClientProvider>,
  );

const settles = () =>
  act(async () => {
    await Promise.resolve();
  });

beforeEach(() => {
  mockChoices.now = choicesWith();
  mockFocused.mockClear();
  mockChangeProfile.mockClear();
  mockChangeProfile.mockImplementation(() => Promise.resolve(true));
  jest.mocked(useServerHas).mockReturnValue(true);
  jest.spyOn(global, 'fetch').mockImplementation(() => new Promise(() => undefined));
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('HomeChoicesPage', () => {
  it('lists the libraries shown, the genres left off and the seasonal rows', async () => {
    const drawn = await drawPage();

    expect(drawn.getByText('Home page')).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Libraries, All' })).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Genres to leave off, None' })).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Seasonal rows, On' })).toBeTruthy();
  });

  it('counts the libraries shown where some are left off, and the genres left off', async () => {
    mockChoices.now = choicesWith({
      preferences: { ...KEEPS_ALL, leftOutLibraryIds: [SHOWS.id], leftOutGenres: ['Horror'] },
    });
    const drawn = await drawPage();

    expect(drawn.getByRole('button', { name: 'Libraries, 1 of 2' })).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Genres to leave off, 1' })).toBeTruthy();
  });

  it('ticks the libraries to show in a list, handing the remote back to its row', async () => {
    const change = aChange();
    mockChoices.now = choicesWith({ change });
    const drawn = await drawPage();

    await userEvent.press(drawn.getByRole('button', { name: 'Libraries, All' }));
    await layOutTheRoom(drawn);
    await userEvent.press(drawn.getByRole('button', { name: 'Shows' }));

    expect(worked(change.mock.calls[0]?.[0], KEEPS_ALL)).toEqual({
      leftOutLibraryIds: [SHOWS.id],
    });

    await userEvent.press(drawn.getByRole('button', { name: 'Close' }));

    expect(mockFocused).toHaveBeenCalledWith('Libraries, All');
  });

  it('heads the libraries by the server each comes from where any is linked', async () => {
    mockChoices.now = choicesWith({ libraries: [FILMS, CABIN_FILMS] });
    const drawn = await drawPage();

    await userEvent.press(drawn.getByRole('button', { name: 'Libraries, All' }));
    await layOutTheRoom(drawn);

    expect(drawn.getByText('This server')).toBeTruthy();
    expect(drawn.getByText('Cabin')).toBeTruthy();
  });

  it('ticks the genres to leave off in a list', async () => {
    const change = aChange();
    mockChoices.now = choicesWith({ change });
    const drawn = await drawPage();

    await userEvent.press(drawn.getByRole('button', { name: 'Genres to leave off, None' }));
    await layOutTheRoom(drawn);
    await userEvent.press(drawn.getByRole('button', { name: 'Horror' }));

    expect(worked(change.mock.calls[0]?.[0], KEEPS_ALL)).toEqual({ leftOutGenres: ['Horror'] });
  });

  it('turns the seasonal rows over the moment the row is pressed', async () => {
    const drawn = await drawPage();

    await userEvent.press(drawn.getByRole('button', { name: 'Seasonal rows, On' }));

    expect(mockChangeProfile).toHaveBeenCalledWith({ showsSeasonalRows: false });
  });

  it('says so where a change could not be saved', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    mockChangeProfile.mockImplementation(() => Promise.resolve(false));
    const drawn = await drawPage();

    await userEvent.press(drawn.getByRole('button', { name: 'Seasonal rows, On' }));
    await settles();

    expect(alert).toHaveBeenCalledWith(
      'Home page',
      'Couldn’t save your home page settings. Try again.',
    );
  });

  it('offers to read the choices again where they could not be read', async () => {
    const readAgain = jest.fn();
    const onTop = jest.fn();
    mockChoices.now = choicesWith({ preferences: null, isUnreadable: true, readAgain });
    const drawn = await drawPage(onTop);

    expect(drawn.queryByRole('button', { name: /^Libraries/u })).toBeNull();

    const readItAgain = drawn.getByRole('button', { name: 'Couldn’t load that., Try again' });

    await fireEvent(readItAgain, 'focus');
    await userEvent.press(readItAgain);

    expect(onTop).toHaveBeenCalledTimes(1);
    expect(readAgain).toHaveBeenCalledTimes(1);
  });

  it('takes the seasonal rows as the first row where the server leaves nothing else to choose', async () => {
    mockChoices.now = choicesWith({ preferences: null, libraries: [], genres: [] });
    const onTop = jest.fn();
    const drawn = await drawPage(onTop);

    await fireEvent(drawn.getByRole('button', { name: 'Seasonal rows, On' }), 'focus');

    expect(onTop).toHaveBeenCalledTimes(1);
  });

  it('leaves off the seasonal rows where the server has none', async () => {
    jest.mocked(useServerHas).mockReturnValue(false);
    const drawn = await drawPage();

    expect(drawn.queryByRole('button', { name: /^Seasonal rows/u })).toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(HomeChoicesPage.displayName).toBe('HomeChoicesPage');
  });
});
