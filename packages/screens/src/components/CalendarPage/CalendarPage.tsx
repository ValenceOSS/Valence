import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Calendar as CalendarIcon } from '@keyline-icons/react';
import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';
import { ReleaseTimeline } from '@ValenceLabs/core/components/ReleaseTimeline/ReleaseTimeline';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { localDayOf } from '@ValenceCore/functions/localDayOf';
import { calendarQueries } from '@ValenceClient/query/calendarQueries';
import { filterCalendar } from '@ValenceClient/calendar/filterCalendar';
import { useWhatIMayDo } from '@ValenceClient/session/useWhatIMayDo';
import { useIsWatchingKids } from '@ValenceClient/profiles/useIsWatchingKids';
import { SEES_EVERY_REQUEST } from '@ValenceContracts/schemas/Permission';
import { NotOnAKidsProfile } from '@ValenceScreens/components/NotOnAKidsProfile/NotOnAKidsProfile';
import { CalendarSubscribe } from '@ValenceScreens/components/CalendarSubscribe/CalendarSubscribe';
import { CalendarFilters } from '@ValenceScreens/components/CalendarPage/components/CalendarFilters/CalendarFilters';
import { usePlace } from '@ValenceScreens/navigation/usePlace';
import { askingOf } from '@ValenceScreens/requests/askingOf';
import { calendarTimelineRows } from '@ValenceScreens/calendar/calendarTimelineRows';
import { calendarWindow } from '@ValenceScreens/calendar/calendarWindow';
import { say } from '@ValenceI18n/say';
import type { CalendarChoice } from '@ValenceScreens/components/CalendarPage/components/CalendarFilters/CalendarFilters.types';
import type { CalendarEntry } from '@ValenceContracts/schemas/ReleaseCalendar';

const EVERYTHING: CalendarChoice = { kinds: 'all', from: 'all', who: 'mine' };

/**
 * The release calendar, filling the window as live TV does: a timeline of when episodes of shows
 * in the library air and when films and shows the viewer asked for come out, four weeks back and
 * on as far as the calendar reads, each show's run a bar across the days beside its name and where it stands.
 * Pressing a show opens it, or the details of what was only asked for. The corner above the shows
 * narrows what it shows and adds it to a calendar app. A kids' profile, which the calendar is kept
 * from, is told so calmly instead.
 */
const CalendarPage = () => {
  const { go } = usePlace();
  const { may } = useWhatIMayDo();
  const [choice, setChoice] = useState<CalendarChoice>(EVERYTHING);
  const today = localDayOf();
  const { from, until } = calendarWindow(today);
  const maySeeEveryone = SEES_EVERY_REQUEST.some(may);
  const who = maySeeEveryone ? choice.who : 'mine';
  const isKids = useIsWatchingKids();
  const asked = useQuery({ ...calendarQueries.releases(from, until, who), enabled: !isKids });
  const rows = calendarTimelineRows(filterCalendar(asked.data ?? [], choice), today);

  const open = (entry: CalendarEntry) => {
    switch (entry.opens.kind) {
      case 'show':
        go({ show: entry.opens.showId });
        break;
      case 'item':
        go({ inspecting: entry.opens.mediaId });
        break;
      case 'asking':
        go({ asking: askingOf({ kind: entry.opens.requestKind, id: entry.opens.catalogueId }) });
        break;
    }
  };

  if (isKids) {
    return <NotOnAKidsProfile />;
  }

  if (asked.isError) {
    return (
      <ErrorState
        size="page"
        title={say('screens.calendarPage.theCalendarCouldNotBeRead')}
        onTryAgain={() => {
          void asked.refetch();
        }}
        tryingAgain={asked.isFetching}
      />
    );
  }

  if (asked.isPending) {
    return <Spinner center="page" label={say('screens.calendarPage.readingTheCalendar')} />;
  }

  return (
    <main className="flex h-[calc(100*var(--app-svh,1svh)-var(--nav-clearance))] min-h-[28rem] flex-col px-2 pb-2">
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[calc(40px*var(--round))] bg-raised">
        <ReleaseTimeline
          label={say('common.calendar')}
          rows={rows.map(({ row }) => row)}
          from={from}
          until={until}
          today={today}
          onOpen={(id) => {
            const chosen = rows.find(({ row }) => row.id === id);

            if (chosen !== undefined) {
              open(chosen.opens);
            }
          }}
          todayLabel={say('common.today')}
          scaleLabel={say('screens.calendarPage.timescale')}
          weeksLabel={say('screens.calendarPage.weeks')}
          monthsLabel={say('screens.calendarPage.months')}
          corner={
            <div className="flex w-full items-center gap-1">
              <h1 className="me-auto ps-1.5 text-sm font-semibold text-text">
                {say('common.calendar')}
              </h1>
              <CalendarFilters
                choice={choice}
                maySeeEveryone={maySeeEveryone}
                onChoose={setChoice}
              />
              <CalendarSubscribe />
            </div>
          }
          empty={
            <ErrorState
              quiet
              icon={CalendarIcon}
              title={say('common.nothingComesOutOnTheseDays')}
              detail={say('common.episodesAndRequestsAppearHere')}
            />
          }
          className="min-h-0 flex-1"
        />
      </div>
    </main>
  );
};

CalendarPage.displayName = 'CalendarPage';

export { CalendarPage };
