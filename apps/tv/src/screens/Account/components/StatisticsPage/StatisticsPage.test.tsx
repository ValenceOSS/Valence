import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, userEvent } from '@testing-library/react-native';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { viewingQueries } from '@ValenceClient/query/viewingQueries';
import { aLibrary } from '@ValenceClient/testing/aLibrary';
import type { HistorySummary } from '@ValenceContracts/schemas/HistorySummary';
import { StatisticsPage } from '@ValenceTv/screens/Account/components/StatisticsPage/StatisticsPage';
import { layOutTheRoom } from '@ValenceTv/testing/layOutTheRoom';

const mockFocused = jest.fn<void, [string | undefined]>();

jest.mock('@ValenceTv/navigation/giveFocusTo', () => ({
  giveFocusTo: (view: { props?: { accessibilityLabel?: string } } | null | undefined) => {
    mockFocused(view?.props?.accessibilityLabel);
  },
}));

jest.mock('@ValenceClient/session/auth', () => ({
  fetchSession: () => new Promise(() => undefined),
}));

const NOTHING: HistorySummary = {
  watching: { secondsWatched: 0, filmsFinished: 0, episodesFinished: 0, showsWatched: 0 },
  music: { secondsListened: 0, plays: 0 },
  books: { booksFinished: 0, booksStarted: 0, audiobooksFinished: 0, secondsListened: 0 },
};

const ALL_TIME: HistorySummary = {
  ...NOTHING,
  watching: { secondsWatched: 36_000, filmsFinished: 4, episodesFinished: 0, showsWatched: 0 },
  music: { secondsListened: 3_600, plays: 12 },
};

const A_WEEK: HistorySummary = {
  ...NOTHING,
  watching: { secondsWatched: 7_200, filmsFinished: 1, episodesFinished: 0, showsWatched: 0 },
};

const aCache = (allTime: HistorySummary): QueryClient => {
  const cache = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });

  cache.setQueryData(libraryQueries.all().queryKey, [
    aLibrary(),
    aLibrary({ id: '00000000-0000-4000-8000-0000000000a2', name: 'Music', kind: 'music' }),
  ]);
  cache.setQueryData(viewingQueries.summary('all').queryKey, allTime);
  cache.setQueryData(viewingQueries.summary('week').queryKey, A_WEEK);

  return cache;
};

const drawPage = (cache: QueryClient, onTop: () => void = jest.fn()) =>
  render(
    <QueryClientProvider client={cache}>
      <StatisticsPage onTop={onTop} />
    </QueryClientProvider>,
  );

beforeEach(() => {
  mockFocused.mockClear();
  jest.spyOn(global, 'fetch').mockImplementation(() => new Promise(() => undefined));
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('StatisticsPage', () => {
  it('starts on all time, with a row for each kind of library watched or heard', async () => {
    const drawn = await drawPage(aCache(ALL_TIME));

    expect(drawn.getByText('Statistics')).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'How far back to look, All time' })).toBeTruthy();
    expect(drawn.getByText('Films and shows')).toBeTruthy();
    expect(drawn.getByText('4 films')).toBeTruthy();
    expect(drawn.getByText('Music')).toBeTruthy();
    expect(drawn.getByText('12 plays')).toBeTruthy();
  });

  it('says so where nothing was watched, played or read in the time', async () => {
    const drawn = await drawPage(aCache(NOTHING));

    expect(
      drawn.getByText('Nothing watched, played or read in this time. It all adds up here.'),
    ).toBeTruthy();
    expect(drawn.queryByText('Films and shows')).toBeNull();
  });

  it('tells when the remote lands on its first row', async () => {
    const onTop = jest.fn();
    const drawn = await drawPage(aCache(ALL_TIME), onTop);

    await fireEvent(drawn.getByRole('button', { name: 'How far back to look, All time' }), 'focus');

    expect(onTop).toHaveBeenCalledTimes(1);
  });

  it('looks back as far as is chosen, handing the remote back to the row', async () => {
    const drawn = await drawPage(aCache(ALL_TIME));

    await userEvent.press(drawn.getByRole('button', { name: 'How far back to look, All time' }));
    await layOutTheRoom(drawn);
    await userEvent.press(drawn.getByRole('button', { name: 'Last 7 days' }));

    expect(drawn.getByRole('button', { name: 'How far back to look, Last 7 days' })).toBeTruthy();
    expect(drawn.getByText('1 film')).toBeTruthy();
    expect(drawn.queryByText('Music')).toBeNull();
    expect(mockFocused).toHaveBeenCalledWith('How far back to look, All time');
  });

  it('closes the list without changing how far back it looks', async () => {
    const drawn = await drawPage(aCache(ALL_TIME));

    await userEvent.press(drawn.getByRole('button', { name: 'How far back to look, All time' }));
    await layOutTheRoom(drawn);
    await userEvent.press(drawn.getByRole('button', { name: 'Close' }));

    expect(drawn.queryByRole('button', { name: 'Last 7 days' })).toBeNull();
    expect(drawn.getByRole('button', { name: 'How far back to look, All time' })).toBeTruthy();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(StatisticsPage.displayName).toBe('StatisticsPage');
  });
});
