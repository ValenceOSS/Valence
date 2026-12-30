import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { aCalendarEntry } from '@ValenceClient/testing/aCalendarEntry';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { CalendarPage } from './CalendarPage';
import type * as Calendar from '@ValenceClient/calendar/fetchReleaseCalendar';

const fetchReleaseCalendar = vi.fn<typeof Calendar.fetchReleaseCalendar>();

const may = vi.hoisted(() => vi.fn(() => false));

const held = vi.hoisted(() => ({ isKids: false }));

vi.mock('@ValenceClient/profiles/useIsWatchingKids', () => ({
  useIsWatchingKids: () => held.isKids,
}));

vi.mock('@ValenceClient/calendar/fetchReleaseCalendar', () => ({
  fetchReleaseCalendar: (...given: Parameters<typeof Calendar.fetchReleaseCalendar>) =>
    fetchReleaseCalendar(...given),
}));

vi.mock('@ValenceClient/session/useWhatIMayDo', () => ({
  useWhatIMayDo: () => ({ may, mayAdminister: false, isLoading: false }),
}));

vi.mock('@ValenceClient/session/auth', () => ({
  fetchSession: () =>
    Promise.resolve({ id: 'me', name: 'Ada', email: 'ada@valence.test', image: null }),
}));

const ASKED = aCalendarEntry({
  id: 'movie:7',
  date: '2026-10-09',
  title: 'A Film',
  episode: null,
  release: 'cinema',
  artworkMediaId: null,
  state: 'wanted',
  source: 'request',
  requestedBy: { id: 'sam', name: 'Sam' },
  opens: { kind: 'asking', requestKind: 'film', catalogueId: '7' },
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 9, 5, 12) });
  fetchReleaseCalendar.mockReset().mockResolvedValue([aCalendarEntry(), ASKED]);
  may.mockReset().mockReturnValue(false);
  window.history.replaceState(null, '', '/calendar');
});

afterEach(() => {
  vi.useRealTimers();
  held.isKids = false;
});

describe('CalendarPage', () => {
  it('says it is reading the calendar until the server answers', async () => {
    fetchReleaseCalendar.mockReturnValue(new Promise(() => undefined));

    renderInAnAddress(<CalendarPage />);

    expect(await screen.findByRole('status', { name: 'Loading calendar' })).toBeInTheDocument();
  });

  it('says the calendar could not be read, and offers to try again', async () => {
    const user = userEvent.setup();

    fetchReleaseCalendar.mockRejectedValueOnce(new Error('down'));

    renderInAnAddress(<CalendarPage />);

    expect(await screen.findByText('Couldn’t load the calendar')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('region', { name: 'Calendar' })).toBeInTheDocument();
  });

  it('reads four weeks back and on as far as the calendar reads, the viewer’s own requests among it', async () => {
    renderInAnAddress(<CalendarPage />);

    expect(await screen.findByRole('region', { name: 'Calendar' })).toBeInTheDocument();
    expect(fetchReleaseCalendar).toHaveBeenCalledWith('2026-09-07', '2027-01-05', 'mine');
  });

  it('reads the weeks around a day picked beyond what it has read', async () => {
    const user = userEvent.setup();

    renderInAnAddress(<CalendarPage />);

    await user.click(await screen.findByRole('button', { name: 'Go to a date' }));

    for (const _ of [1, 2, 3]) {
      await user.click(screen.getByRole('button', { name: 'Next month' }));
    }

    await user.click(screen.getByRole('button', { name: /20 January 2027|January 20, 2027/u }));

    expect(fetchReleaseCalendar).toHaveBeenLastCalledWith('2026-12-23', '2027-04-22', 'mine');
    expect(screen.getByRole('region', { name: 'Calendar' })).toBeInTheDocument();
  });

  it('keeps what it has read for a day picked within it', async () => {
    const user = userEvent.setup();

    renderInAnAddress(<CalendarPage />);

    await user.click(await screen.findByRole('button', { name: 'Go to a date' }));
    await user.click(screen.getByRole('button', { name: /20 October 2026|October 20, 2026/u }));

    expect(fetchReleaseCalendar).toHaveBeenCalledTimes(1);
  });

  it('lays each show and film out as a row of the timeline', async () => {
    renderInAnAddress(<CalendarPage />);

    expect(await screen.findByRole('group', { name: 'A Show' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'A Film' })).toBeInTheDocument();
  });

  it('draws the timeline with no rows where nothing comes out', async () => {
    fetchReleaseCalendar.mockResolvedValue([]);

    renderInAnAddress(<CalendarPage />);

    expect(await screen.findByRole('region', { name: 'Calendar' })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'A Show' })).toBeNull();
    expect(screen.queryByRole('group', { name: 'A Film' })).toBeNull();
  });

  it('opens the show an episode is of', async () => {
    const user = userEvent.setup();

    renderInAnAddress(<CalendarPage />);
    await user.click(
      await screen.findByRole('button', { name: 'A Show, S2 E5 · Fifth, Not out yet' }),
    );

    expect(new URLSearchParams(window.location.search).get('show')).toBe('series-1');
  });

  it('opens the details of something only asked for', async () => {
    const user = userEvent.setup();

    renderInAnAddress(<CalendarPage />);
    await user.click(await screen.findByRole('button', { name: 'A Film, In cinemas, Missing' }));

    expect(new URLSearchParams(window.location.search).get('ask')).toBe('film:7');
  });

  it('opens a title the library holds', async () => {
    const user = userEvent.setup();

    fetchReleaseCalendar.mockResolvedValue([
      aCalendarEntry({
        id: 'movie:1',
        title: 'A Held Film',
        episode: null,
        release: 'digital',
        opens: { kind: 'item', mediaId: 'film-1' },
      }),
    ]);
    renderInAnAddress(<CalendarPage />);
    await user.click(
      await screen.findByRole('button', { name: 'A Held Film, To buy or rent, Not out yet' }),
    );

    expect(new URLSearchParams(window.location.search).get('item')).toBe('film-1');
  });

  it('reads everybody’s requests for somebody who may see them and asks to', async () => {
    const user = userEvent.setup();

    may.mockReturnValue(true);
    renderInAnAddress(<CalendarPage />);
    await user.click(await screen.findByRole('button', { name: 'Filter calendar' }));
    await user.click(await screen.findByRole('menuitemradio', { name: 'Everyone' }));

    expect(fetchReleaseCalendar).toHaveBeenLastCalledWith('2026-09-07', '2027-01-05', 'everyone');
  });

  it('narrows what it shows to what is chosen', async () => {
    const user = userEvent.setup();

    renderInAnAddress(<CalendarPage />);
    await user.click(await screen.findByRole('button', { name: 'Filter calendar' }));
    await user.click(await screen.findByRole('menuitemradio', { name: 'Films' }));

    expect(screen.queryByRole('group', { name: 'A Show' })).toBeNull();
    expect(screen.getByRole('group', { name: 'A Film' })).toBeInTheDocument();
  });

  it('says calmly that the calendar is not on a kids’ profile, reading nothing', () => {
    held.isKids = true;

    renderInAnAddress(<CalendarPage />);

    expect(fetchReleaseCalendar).not.toHaveBeenCalled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(CalendarPage.displayName).toBe('CalendarPage');
  });
});
