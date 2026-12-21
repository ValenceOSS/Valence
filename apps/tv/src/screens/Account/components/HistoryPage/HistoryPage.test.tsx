import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, userEvent } from '@testing-library/react-native';
import { viewingQueries } from '@ValenceClient/query/viewingQueries';
import { aViewing } from '@ValenceClient/testing/aViewing';
import type { Viewing } from '@ValenceContracts/schemas/Viewing';
import { HistoryPage } from '@ValenceTv/screens/Account/components/HistoryPage/HistoryPage';

jest.mock('@ValenceClient/session/auth', () => ({
  fetchSession: () => new Promise(() => undefined),
}));

const ARRIVAL = aViewing({ lastWatchedAt: new Date(Date.now() - 60_000).toISOString() });

const aCache = (watched: Viewing[] | null): QueryClient => {
  const cache = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });

  if (watched !== null) {
    cache.setQueryData(viewingQueries.history().queryKey, { pages: [watched], pageParams: [0] });
  }

  return cache;
};

type Told = {
  onOpen?: (wanted: { kind: 'film' | 'show'; mediaId: string; seriesId?: string | null }) => void;
  onHistory?: () => void;
  onTop?: () => void;
  onBelow?: () => void;
  isReady?: boolean;
};

const drawPage = (cache: QueryClient, told: Told = {}) =>
  render(
    <QueryClientProvider client={cache}>
      <HistoryPage
        onOpen={told.onOpen ?? jest.fn()}
        onHistory={told.onHistory ?? jest.fn()}
        onTop={told.onTop ?? jest.fn()}
        onBelow={told.onBelow ?? jest.fn()}
        isReady={told.isReady ?? true}
      />
    </QueryClientProvider>,
  );

beforeEach(() => {
  jest.spyOn(global, 'fetch').mockImplementation(() => new Promise(() => undefined));
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('HistoryPage', () => {
  it('shows what was watched last, with the whole history beneath it', async () => {
    const drawn = await drawPage(aCache([ARRIVAL]));

    expect(drawn.getByText('History')).toBeTruthy();
    expect(drawn.getByText('Arrival')).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Watch history' })).toBeTruthy();
  });

  it('opens what was chosen, and the whole history', async () => {
    const onOpen = jest.fn();
    const onHistory = jest.fn();
    const drawn = await drawPage(aCache([ARRIVAL]), { onOpen, onHistory });

    await userEvent.press(drawn.getByText('Arrival'));
    await userEvent.press(drawn.getByRole('button', { name: 'Watch history' }));

    expect(onOpen).toHaveBeenCalledWith({
      kind: 'film',
      mediaId: ARRIVAL.mediaItemId,
      seriesId: null,
    });
    expect(onHistory).toHaveBeenCalledTimes(1);
  });

  it('tells when the remote lands on the row of what was watched, and on the row beneath', async () => {
    const onTop = jest.fn();
    const onBelow = jest.fn();
    const drawn = await drawPage(aCache([ARRIVAL]), { onTop, onBelow });

    await fireEvent(drawn.getByLabelText(/^Arrival, /u), 'focus');

    expect(onTop).toHaveBeenCalledTimes(1);

    await fireEvent(drawn.getByRole('button', { name: 'Watch history' }), 'focus');

    expect(onBelow).toHaveBeenCalledTimes(1);
  });

  it('says what will show here while nothing has been watched', async () => {
    const drawn = await drawPage(aCache([]));

    expect(
      drawn.getByText('What you watch shows up here, so you can pick up where you left off.'),
    ).toBeTruthy();
    expect(drawn.queryByRole('button', { name: 'Watch history' })).toBeNull();
  });

  it('takes the whole history row as the page’s first while what was watched is still being read', async () => {
    const onTop = jest.fn();
    const onBelow = jest.fn();
    const drawn = await drawPage(aCache(null), { onTop, onBelow });

    await fireEvent(drawn.getByRole('button', { name: 'Watch history' }), 'focus');

    expect(onTop).toHaveBeenCalledTimes(1);
    expect(onBelow).not.toHaveBeenCalled();
  });

  it('shows only the shape of what was watched while the remote is passing', async () => {
    const drawn = await drawPage(aCache([ARRIVAL]), { isReady: false });

    expect(drawn.queryByText('Arrival')).toBeNull();
    expect(drawn.getByRole('button', { name: 'Watch history' })).toBeTruthy();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(HistoryPage.displayName).toBe('HistoryPage');
  });
});
