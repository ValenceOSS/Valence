import type { CalendarDay } from '@ValenceClient/calendar/groupCalendarByDay';
import type { CalendarEntry } from '@ValenceContracts/schemas/ReleaseCalendar';

type CalendarDayShelfProps = {
  day: CalendarDay;
  name: string;
  onFocus: () => void;
  onOpen: (entry: CalendarEntry) => void;
};

export type { CalendarDayShelfProps };
