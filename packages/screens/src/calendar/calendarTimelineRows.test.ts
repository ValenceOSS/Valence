import { describe, expect, it } from 'vitest';
import { aCalendarEntry } from '@ValenceClient/testing/aCalendarEntry';
import { calendarTimelineRows } from './calendarTimelineRows';

const FIFTH = aCalendarEntry({ id: 'e5', date: '2026-10-01', state: 'available' });

const SIXTH = aCalendarEntry({
  id: 'e6',
  date: '2026-10-08',
  episode: { seasonNumber: 2, episodeNumber: 6, title: 'Sixth', stillUrl: null },
  state: 'wanted',
});

describe('calendarTimelineRows', () => {
  it('makes one row of a show, its releases in order, standing where its next one does', () => {
    const [shown] = calendarTimelineRows([SIXTH, FIFTH], '2026-10-05');

    expect(shown?.row.title).toBe('A Show');
    expect(shown?.row.releases.map((release) => release.id)).toEqual(['e5', 'e6']);
    expect(shown?.row.state).toEqual({ label: 'Missing', tone: 'warning' });
    expect(shown?.opens).toBe(SIXTH);
  });

  it('stands where its last release does once all of them are out', () => {
    const [shown] = calendarTimelineRows([FIFTH, SIXTH], '2026-12-01');

    expect(shown?.opens).toBe(SIXTH);
  });

  it('names each release the way the calendar does', () => {
    const [shown] = calendarTimelineRows([FIFTH], '2026-10-05');

    expect(shown?.row.releases[0]?.label).toMatch(/2.*5/);
  });

  it('gives no rows where nothing comes out', () => {
    expect(calendarTimelineRows([], '2026-10-05')).toEqual([]);
  });
});
