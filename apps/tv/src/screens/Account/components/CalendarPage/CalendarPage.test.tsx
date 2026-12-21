import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, userEvent } from '@testing-library/react-native';
import { calendarQueries } from '@ValenceClient/query/calendarQueries';
import { aCalendarEntry } from '@ValenceClient/testing/aCalendarEntry';
import { addDays } from '@ValenceCore/functions/addDays';
import { localDayOf } from '@ValenceCore/functions/localDayOf';
import type { CalendarEntry } from '@ValenceContracts/schemas/ReleaseCalendar';
import { CalendarPage } from '@ValenceTv/screens/Account/components/CalendarPage/CalendarPage';

jest.mock('@ValenceClient/session/auth', () => ({
  fetchSession: () => new Promise(() => undefined),
}));

const TODAY = localDayOf();

const onDay = (after: number): CalendarEntry =>
  aCalendarEntry({
    id: `tv:${after.toString()}`,
    date: addDays(TODAY, after),
    title: `Show ${after.toString()}`,
  });

const aCache = (entries: CalendarEntry[] | null): QueryClient => {
  const cache = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });

  if (entries !== null) {
    cache.setQueryData(
      calendarQueries.releases(TODAY, addDays(TODAY, 59), 'mine').queryKey,
      entries,
    );
  }

  return cache;
};

type Told = {
  onOpen?: (entry: CalendarEntry) => void;
  onTop?: () => void;
  onBelow?: () => void;
  isReady?: boolean;
};

const drawPage = (cache: QueryClient, told: Told = {}) =>
  render(
    <QueryClientProvider client={cache}>
      <CalendarPage
        onOpen={told.onOpen ?? jest.fn()}
        onTop={told.onTop ?? jest.fn()}
        onBelow={told.onBelow ?? jest.fn()}
        isReady={told.isReady ?? true}
      />
    </QueryClientProvider>,
  );

const card = (after: number) => ({ name: new RegExp(`^Show ${after.toString()}\\b`, 'u') });

beforeEach(() => {
  jest.spyOn(global, 'fetch').mockImplementation(() => new Promise(() => undefined));
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('CalendarPage', () => {
  it('shelves what comes out by day, naming today and tomorrow', async () => {
    const drawn = await drawPage(aCache([onDay(1), onDay(0)]));

    expect(drawn.getByText('Calendar')).toBeTruthy();
    expect(drawn.getByText('Today')).toBeTruthy();
    expect(drawn.getByText('Tomorrow')).toBeTruthy();
    expect(drawn.getByRole('button', card(0))).toBeTruthy();
    expect(drawn.getByRole('button', card(1))).toBeTruthy();
  });

  it('opens the entry chosen', async () => {
    const onOpen = jest.fn();
    const entry = onDay(0);
    const drawn = await drawPage(aCache([entry]), { onOpen });

    await userEvent.press(drawn.getByRole('button', card(0)));

    expect(onOpen).toHaveBeenCalledWith(entry);
  });

  it('tells when the remote lands on the first day, and on a day after it', async () => {
    const onTop = jest.fn();
    const onBelow = jest.fn();
    const drawn = await drawPage(aCache([onDay(0), onDay(1)]), { onTop, onBelow });

    await fireEvent(drawn.getByRole('button', card(0)), 'focus');

    expect(onTop).toHaveBeenCalledTimes(1);
    expect(onBelow).not.toHaveBeenCalled();

    await fireEvent(drawn.getByRole('button', card(1)), 'focus');

    expect(onBelow).toHaveBeenCalledTimes(1);
  });

  it('builds a week of days at a time, the next as the remote nears the last', async () => {
    const drawn = await drawPage(aCache([0, 1, 2, 3, 4, 5, 6, 7, 8].map(onDay)));

    expect(drawn.getByRole('button', card(6))).toBeTruthy();
    expect(drawn.queryByRole('button', card(7))).toBeNull();

    await fireEvent(drawn.getByRole('button', card(5)), 'focus');

    expect(drawn.getByRole('button', card(8))).toBeTruthy();
  });

  it('says so while nothing comes out', async () => {
    const drawn = await drawPage(aCache([]));

    expect(drawn.getByText('No releases on these dates')).toBeTruthy();
    expect(
      drawn.getByText(
        'Episodes of shows in your library, and films and shows you’ve requested, appear here once they have a release date.',
      ),
    ).toBeTruthy();
  });

  it('shows only the shape of its shelves while the remote is passing', async () => {
    const drawn = await drawPage(aCache([onDay(0)]), { isReady: false });

    expect(drawn.queryByRole('button', card(0))).toBeNull();
    expect(drawn.queryByText('Today')).toBeNull();
  });

  it('says the calendar could not be read where reading it failed', async () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('offline'));
    const drawn = await drawPage(aCache(null));

    expect(await drawn.findByText('Couldn’t load these.')).toBeTruthy();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(CalendarPage.displayName).toBe('CalendarPage');
  });
});
