import type { CalendarFilter } from '@ValenceClient/calendar/filterCalendar';
import type { CalendarAudience } from '@ValenceContracts/schemas/ReleaseCalendar';

type CalendarChoice = CalendarFilter & { who: CalendarAudience };

type CalendarFiltersProps = {
  choice: CalendarChoice;
  maySeeEveryone: boolean;
  onChoose: (next: CalendarChoice) => void;
};

export type { CalendarChoice, CalendarFiltersProps };
