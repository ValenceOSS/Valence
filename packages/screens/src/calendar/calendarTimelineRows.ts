import { describeCalendarEntry } from '@ValenceClient/calendar/describeCalendarEntry';
import { describeCalendarRun } from '@ValenceClient/calendar/describeCalendarRun';
import { describeCalendarState } from '@ValenceClient/calendar/describeCalendarState';
import { posterOfCalendarEntry } from '@ValenceClient/calendar/posterOfCalendarEntry';
import { timelineRowsOf } from '@ValenceClient/calendar/timelineRowsOf';
import { CALENDAR_STATE_TONES } from '@ValenceScreens/calendar/CALENDAR_STATE_TONES';
import type { TimelineRow } from '@ValenceLabs/core/components/ReleaseTimeline/ReleaseTimeline.types';
import type { CalendarEntry } from '@ValenceContracts/schemas/ReleaseCalendar';

/**
 * The release calendar's entries as the rows of its timeline: one for each show or film, the
 * soonest to start first, named with what of it comes out, and showing its poster and where its
 * latest release that is out stands, or its next where none is yet.
 *
 * @param entries - What comes out in the days shown.
 * @param today - Today, as YYYY-MM-DD.
 * @returns The rows, each with the entry pressing it opens.
 */
const calendarTimelineRows = (
  entries: readonly CalendarEntry[],
  today: string,
): { row: TimelineRow; opens: CalendarEntry }[] =>
  timelineRowsOf(entries).flatMap((run) => {
    const next = run.entries.find((entry) => entry.date >= today) ?? run.entries.at(-1);

    const latest = run.entries.findLast(
      (entry) => entry.date <= today && entry.state !== 'notOutYet',
    );
    const standing = latest ?? next;

    if (next === undefined || standing === undefined) {
      return [];
    }

    return [
      {
        opens: next,
        row: {
          id: run.key,
          title: run.title,
          detail: describeCalendarRun(run.entries),
          poster: posterOfCalendarEntry(next),
          state: {
            label: describeCalendarState(standing.state).label,
            tone: CALENDAR_STATE_TONES[standing.state],
          },
          releases: run.entries.map((entry) => ({
            id: entry.id,
            date: entry.date,
            label: describeCalendarEntry(entry),
          })),
        },
      },
    ];
  });

export { calendarTimelineRows };
